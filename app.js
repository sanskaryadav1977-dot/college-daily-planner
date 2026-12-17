const defaultTasks = [
  { id: 1, time: "07:00", title: "Morning routine", detail: "Breakfast & get ready", category: "personal", duration: "45 min", completed: true },
  { id: 2, time: "08:30", title: "Calculus lecture", detail: "Science Building · Room 204", category: "college", duration: "1.5 hours", completed: true },
  { id: 3, time: "10:30", title: "Data Structures revision", detail: "Library · Chapter 7", category: "college", duration: "1 hour", completed: true },
  { id: 4, time: "12:30", title: "Lunch break", detail: "Cafeteria", category: "personal", duration: "45 min", completed: false },
  { id: 5, time: "14:00", title: "Group project meeting", detail: "Study Hall · Room 12", category: "college", duration: "1 hour", completed: false },
  { id: 6, time: "16:00", title: "Gym workout", detail: "Campus fitness center", category: "health", duration: "1 hour", completed: false },
  { id: 7, time: "18:30", title: "Read & reflect", detail: "Personal development", category: "growth", duration: "30 min", completed: false },
  { id: 8, time: "20:00", title: "Plan tomorrow", detail: "Review tasks & prepare", category: "personal", duration: "20 min", completed: false }
];

let tasks = JSON.parse(localStorage.getItem("daymarkTasks") || "null") || defaultTasks;
const timeline = document.getElementById("timeline");
const weekStrip = document.getElementById("weekStrip");
const taskDialog = document.getElementById("taskDialog");

function formatTime(time) {
  const [hour, minute] = time.split(":").map(Number);
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function renderTasks(filter = "all") {
  timeline.innerHTML = "";
  const visibleTasks = filter === "all" ? tasks : tasks.filter((task) => task.category === filter);

  visibleTasks.forEach((task) => {
    const item = document.createElement("article");
    item.className = `timeline-item${task.completed ? " completed" : ""}`;
    item.dataset.id = task.id;
    item.innerHTML = `
      <time class="task-time">${formatTime(task.time)}</time>
      <button class="task-check" aria-label="${task.completed ? "Mark incomplete" : "Mark complete"}">
        <svg viewBox="0 0 24 24"><path d="m5 12 4 4 10-10"/></svg>
      </button>
      <div class="task-copy">
        <strong>${escapeHtml(task.title)}</strong>
        <span>${escapeHtml(task.detail)} · ${escapeHtml(task.duration)}</span>
      </div>
      <span class="category-pill ${task.category}">${task.category}</span>
    `;
    timeline.appendChild(item);
  });

  updateStats();
  localStorage.setItem("daymarkTasks", JSON.stringify(tasks));
}

function updateStats() {
  const completed = tasks.filter((task) => task.completed).length;
  document.getElementById("completedCount").textContent = `${completed} / ${tasks.length}`;
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function renderWeek() {
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  weekStrip.innerHTML = "";

  for (let i = 0; i < 7; i += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const button = document.createElement("button");
    button.className = `day-cell${date.toDateString() === now.toDateString() ? " active" : ""}`;
    button.innerHTML = `<span>${date.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase()}</span><strong>${date.getDate()}</strong>`;
    weekStrip.appendChild(button);
  }
}

timeline.addEventListener("click", (event) => {
  const checkButton = event.target.closest(".task-check");
  if (!checkButton) return;
  const item = checkButton.closest(".timeline-item");
  const task = tasks.find((entry) => entry.id === Number(item.dataset.id));
  task.completed = !task.completed;
  renderTasks();
});

document.getElementById("addTaskButton").addEventListener("click", () => taskDialog.showModal());
document.getElementById("closeDialog").addEventListener("click", () => taskDialog.close());

document.getElementById("taskForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.getElementById("taskName").value.trim();
  if (!name) return;
  const category = document.getElementById("taskCategory").value;
  const time = document.getElementById("taskTime").value;
  const duration = document.getElementById("taskDuration").value;
  tasks.push({
    id: Date.now(),
    time,
    title: name,
    detail: category === "college" ? "College work" : `${category[0].toUpperCase()}${category.slice(1)} time`,
    category,
    duration,
    completed: false
  });
  tasks.sort((a, b) => a.time.localeCompare(b.time));
  renderTasks();
  event.target.reset();
  taskDialog.close();
});

document.getElementById("themeButton").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("daymarkTheme", document.body.classList.contains("dark") ? "dark" : "light");
});

document.querySelectorAll(".nav-item[data-view]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item[data-view]").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    const view = button.dataset.view;
    const titles = {
      today: "Good morning, Alex",
      week: "Your weekly plan",
      college: "College workspace",
      exams: "Exam preparations",
      growth: "Personal development"
    };
    document.getElementById("pageTitle").textContent = titles[view];
  });
});

let activeFilter = "all";
document.getElementById("filterButton").addEventListener("click", () => {
  const filters = ["all", "college", "personal", "health", "growth"];
  activeFilter = filters[(filters.indexOf(activeFilter) + 1) % filters.length];
  document.getElementById("filterButton").lastChild.textContent = activeFilter === "all" ? " Filter" : ` ${activeFilter[0].toUpperCase()}${activeFilter.slice(1)}`;
  renderTasks(activeFilter);
});

if (localStorage.getItem("daymarkTheme") === "dark") document.body.classList.add("dark");
renderWeek();
renderTasks();
