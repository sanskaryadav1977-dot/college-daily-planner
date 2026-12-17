import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./supabase-config.js";

const defaultTasks = [
  { task_time: "07:00", title: "Morning routine", detail: "Breakfast & get ready", category: "personal", duration: "45 min", completed: true },
  { task_time: "08:30", title: "Calculus lecture", detail: "Science Building · Room 204", category: "college", duration: "1.5 hours", completed: true },
  { task_time: "10:30", title: "Data Structures revision", detail: "Library · Chapter 7", category: "college", duration: "1 hour", completed: true },
  { task_time: "12:30", title: "Lunch break", detail: "Cafeteria", category: "personal", duration: "45 min", completed: false },
  { task_time: "14:00", title: "Group project meeting", detail: "Study Hall · Room 12", category: "college", duration: "1 hour", completed: false },
  { task_time: "16:00", title: "Gym workout", detail: "Campus fitness center", category: "health", duration: "1 hour", completed: false },
  { task_time: "18:30", title: "Read & reflect", detail: "Personal development", category: "growth", duration: "30 min", completed: false },
  { task_time: "20:00", title: "Plan tomorrow", detail: "Review tasks & prepare", category: "personal", duration: "20 min", completed: false }
];

const elements = {
  authScreen: document.getElementById("authScreen"),
  appShell: document.getElementById("appShell"),
  authForm: document.getElementById("authForm"),
  authTitle: document.getElementById("authTitle"),
  authSubmit: document.getElementById("authSubmit"),
  authSwitch: document.getElementById("authSwitch"),
  authModeButton: document.getElementById("authModeButton"),
  authMessage: document.getElementById("authMessage"),
  timeline: document.getElementById("timeline"),
  weekStrip: document.getElementById("weekStrip"),
  taskDialog: document.getElementById("taskDialog"),
  examDialog: document.getElementById("examDialog"),
  examList: document.getElementById("examList"),
  examEmpty: document.getElementById("examEmpty"),
  goalsList: document.getElementById("goalsList")
};

let supabase;
let currentUser;
let tasks = [];
let exams = [];
let goals = [];
let selectedDate = dateToISO(new Date());
let activeFilter = "all";
let authMode = "signin";

function dateToISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTime(time) {
  const [hour, minute] = time.split(":").map(Number);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value ?? "";
  return element.innerHTML;
}

function setAuthMessage(message, isError = false) {
  elements.authMessage.textContent = message;
  elements.authMessage.classList.toggle("error", isError);
}

function showAuth(message = "", isError = false) {
  currentUser = undefined;
  elements.appShell.hidden = true;
  elements.authScreen.hidden = false;
  setAuthMessage(message, isError);
}

function showApp(user) {
  currentUser = user;
  elements.authScreen.hidden = true;
  elements.appShell.hidden = false;
  const name = user.user_metadata?.full_name || user.email?.split("@")[0] || "Student";
  document.querySelector(".profile strong").textContent = name;
  document.querySelector(".profile span").textContent = user.email || "Student";
  document.querySelector(".avatar").textContent = name.slice(0, 2).toUpperCase();
}

function renderWeek() {
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  elements.weekStrip.innerHTML = "";

  for (let i = 0; i < 7; i += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const isoDate = dateToISO(date);
    const button = document.createElement("button");
    button.className = `day-cell${isoDate === selectedDate ? " active" : ""}`;
    button.dataset.date = isoDate;
    button.innerHTML = `<span>${date.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase()}</span><strong>${date.getDate()}</strong>`;
    elements.weekStrip.appendChild(button);
  }
  updateDateHeading();
}

function updateDateHeading() {
  const date = new Date(`${selectedDate}T12:00:00`);
  const isToday = selectedDate === dateToISO(new Date());
  document.getElementById("todayLabel").textContent =
    `${date.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase()} · ${date.toLocaleDateString("en-US", { month: "long", day: "numeric" }).toUpperCase()}`;
  document.getElementById("pageTitle").textContent = isToday
    ? `Good morning, ${currentUser?.user_metadata?.full_name || currentUser?.email?.split("@")[0] || "there"}`
    : date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function renderTasks() {
  elements.timeline.innerHTML = "";
  const visibleTasks = activeFilter === "all" ? tasks : tasks.filter((task) => task.category === activeFilter);

  visibleTasks.forEach((task) => {
    const item = document.createElement("article");
    item.className = `timeline-item${task.completed ? " completed" : ""}`;
    item.dataset.id = task.id;
    item.innerHTML = `
      <time class="task-time">${formatTime(task.task_time)}</time>
      <button class="task-check" aria-label="${task.completed ? "Mark incomplete" : "Mark complete"}">
        <svg viewBox="0 0 24 24"><path d="m5 12 4 4 10-10"/></svg>
      </button>
      <div class="task-copy">
        <strong>${escapeHtml(task.title)}</strong>
        <span>${escapeHtml(task.detail)} · ${escapeHtml(task.duration)}</span>
      </div>
      <span class="category-pill ${escapeHtml(task.category)}">${escapeHtml(task.category)}</span>
    `;
    elements.timeline.appendChild(item);
  });

  const completed = tasks.filter((task) => task.completed).length;
  document.getElementById("completedCount").textContent = `${completed} / ${tasks.length}`;
  if (visibleTasks.length === 0) {
    elements.timeline.innerHTML = '<p class="empty-note">No tasks planned for this day yet.</p>';
  }
}

function renderExams() {
  elements.examList.innerHTML = "";
  elements.examEmpty.hidden = exams.length > 0;
  exams.forEach((exam, index) => {
    const date = new Date(`${exam.exam_date}T12:00:00`);
      const daysUntil = Math.max(0, Math.round(
        (new Date(`${exam.exam_date}T00:00:00`) - new Date(`${dateToISO(new Date())}T00:00:00`)) / 86400000
      ));
    const item = document.createElement("article");
    item.className = "exam-item";
    item.dataset.id = exam.id;
    item.innerHTML = `
      <div class="exam-date${index % 2 ? " purple" : ""}">
        <strong>${date.getDate()}</strong>
        <span>${date.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}</span>
      </div>
      <div class="exam-info">
        <strong>${escapeHtml(exam.title)}</strong>
        <span>${escapeHtml(exam.course_code)} · ${formatTime(exam.exam_time)}</span>
      </div>
      <span class="exam-days">${daysUntil}d</span>
      <button class="exam-delete" type="button" aria-label="Delete ${escapeHtml(exam.title)}">Remove</button>
    `;
    elements.examList.appendChild(item);
  });
}

function renderGoals() {
  elements.goalsList.innerHTML = "";
  const weekStart = new Date(`${selectedDate}T12:00:00`);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  document.getElementById("goalWeekLabel").textContent = `WEEK OF ${weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase()}`;
  goals.forEach((goal, index) => {
    const percent = Math.min(100, Math.round((Number(goal.current_value) / Number(goal.target_value)) * 100));
    const fillClass = ["green-fill", "orange-fill", "purple-fill"][index % 3];
    const row = document.createElement("div");
    row.className = "goal";
    row.dataset.id = goal.id;
    row.innerHTML = `
      <div class="goal-copy">
        <span>${escapeHtml(goal.name)}</span>
        <strong>${goal.current_value} / ${goal.target_value} ${escapeHtml(goal.unit)}
          <button class="goal-update" type="button" aria-label="Update ${escapeHtml(goal.name)}">Update</button>
        </strong>
      </div>
      <div class="progress-track"><div class="progress-fill ${fillClass}" style="width: ${percent}%"></div></div>
    `;
    elements.goalsList.appendChild(row);
  });
}

async function seedInitialData() {
  const { data: existingTasks, error: taskCheckError } = await supabase
    .from("planner_tasks").select("id").eq("user_id", currentUser.id).limit(1);
  if (taskCheckError) throw taskCheckError;

  if (existingTasks.length === 0) {
    const storedTasks = localStorage.getItem("daymarkTasks");
    const tasksToSeed = storedTasks
      ? JSON.parse(storedTasks).map((task) => ({
          task_time: task.time,
          title: task.title,
          detail: task.detail,
          category: task.category,
          duration: task.duration,
          completed: task.completed
        }))
      : defaultTasks;
    const { error } = await supabase.from("planner_tasks").insert(
      tasksToSeed.map((task) => ({ ...task, user_id: currentUser.id, scheduled_date: dateToISO(new Date()) }))
    );
    if (error) throw error;
    localStorage.removeItem("daymarkTasks");
  }

  const { data: existingExams, error: examCheckError } = await supabase
    .from("planner_exams").select("id").eq("user_id", currentUser.id).limit(1);
  if (examCheckError) throw examCheckError;
  if (existingExams.length === 0) {
    const today = new Date();
    const seedExams = [
      { title: "Data Structures", course_code: "CS201", offset: 4, exam_time: "10:00" },
      { title: "Business Ethics", course_code: "MG204", offset: 8, exam_time: "14:00" }
    ].map(({ offset, ...exam }) => {
      const examDate = new Date(today);
      examDate.setDate(today.getDate() + offset);
      return { ...exam, exam_date: dateToISO(examDate), user_id: currentUser.id };
    });
    const { error } = await supabase.from("planner_exams").insert(seedExams);
    if (error) throw error;
  }

  const { data: existingGoals, error: goalCheckError } = await supabase
    .from("planner_goals").select("id").eq("user_id", currentUser.id)
    .eq("week_start", dateToISO(startOfWeek(new Date()))).limit(1);
  if (goalCheckError) throw goalCheckError;
  if (existingGoals.length === 0) {
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    const seedGoals = [
      { name: "Deep work", current_value: 6, target_value: 10, unit: "hrs" },
      { name: "Exercise", current_value: 3, target_value: 5, unit: "days" },
      { name: "Reading", current_value: 120, target_value: 200, unit: "pages" }
    ].map((goal) => ({ ...goal, week_start: dateToISO(weekStart), user_id: currentUser.id }));
    const { error } = await supabase.from("planner_goals").insert(seedGoals);
    if (error) throw error;
  }
}

async function loadDay() {
  const { data, error } = await supabase
    .from("planner_tasks")
    .select("*")
    .eq("user_id", currentUser.id)
    .eq("scheduled_date", selectedDate)
    .order("task_time");
  if (error) throw error;
  tasks = data.map((task) => ({ ...task, task_time: task.task_time.slice(0, 5) }));
  renderWeek();
  renderTasks();
}

async function loadDashboard() {
  await seedInitialData();
  const [examResult, goalResult] = await Promise.all([
    supabase.from("planner_exams").select("*").eq("user_id", currentUser.id)
      .gte("exam_date", dateToISO(new Date())).order("exam_date").order("exam_time"),
    supabase.from("planner_goals").select("*").eq("user_id", currentUser.id)
      .eq("week_start", dateToISO(startOfWeek(new Date(`${selectedDate}T12:00:00`)))).order("created_at")
  ]);
  if (examResult.error) throw examResult.error;
  if (goalResult.error) throw goalResult.error;
  exams = examResult.data.map((exam) => ({ ...exam, exam_time: exam.exam_time.slice(0, 5) }));
  goals = goalResult.data;
  renderExams();
  renderGoals();
  await loadDay();
}

function startOfWeek(date) {
  const start = new Date(date);
  start.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return start;
}

async function startApp(user) {
  if (!user || currentUser?.id === user.id && !elements.appShell.hidden) return;
  currentUser = user;
  selectedDate = dateToISO(new Date());
  showApp(user);
  try {
    await loadDashboard();
  } catch (error) {
    console.error("Could not load planner data:", error);
    showAuth(`Could not load your saved planner data: ${error.message}`, true);
  }
}

function setAuthMode(mode) {
  authMode = mode;
  const creating = mode === "signup";
  elements.authTitle.textContent = creating ? "Create your account" : "Welcome back";
  elements.authSubmit.textContent = creating ? "Create account" : "Sign in";
  document.getElementById("authPassword").autocomplete = creating ? "new-password" : "current-password";
  elements.authSwitch.firstChild.textContent = creating ? "Already have an account? " : "New to Daymark? ";
  elements.authModeButton.textContent = creating ? "Sign in" : "Create an account";
  setAuthMessage("");
}

elements.authModeButton.addEventListener("click", () => setAuthMode(authMode === "signin" ? "signup" : "signin"));
elements.authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return;
  elements.authSubmit.disabled = true;
  setAuthMessage(authMode === "signup" ? "Creating your account…" : "Signing in…");
  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPassword").value;
  const result = authMode === "signup"
    ? await supabase.auth.signUp({ email, password })
    : await supabase.auth.signInWithPassword({ email, password });
  elements.authSubmit.disabled = false;
  if (result.error) {
    setAuthMessage(result.error.message, true);
  } else if (authMode === "signup" && !result.data.session) {
    setAuthMessage("Account created. Check your email to confirm it, then sign in.");
  } else if (result.data.session) {
    await startApp(result.data.user);
  }
});

document.getElementById("signOutButton").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) {
    alert(`Could not sign out: ${error.message}`);
    return;
  }
  showAuth("You have been signed out.");
});

elements.weekStrip.addEventListener("click", async (event) => {
  const dayButton = event.target.closest(".day-cell");
  if (!dayButton || dayButton.dataset.date === selectedDate) return;
  selectedDate = dayButton.dataset.date;
  try {
    await loadDay();
  } catch (error) {
    console.error("Could not load tasks for this date:", error);
    alert(`Could not load this day's tasks: ${error.message}`);
  }
});

elements.timeline.addEventListener("click", async (event) => {
  const checkButton = event.target.closest(".task-check");
  if (!checkButton) return;
  const task = tasks.find((entry) => entry.id === checkButton.closest(".timeline-item").dataset.id);
  const completed = !task.completed;
  const { error } = await supabase.from("planner_tasks").update({ completed })
    .eq("id", task.id).eq("user_id", currentUser.id);
  if (error) {
    alert(`Could not update task: ${error.message}`);
    return;
  }
  task.completed = completed;
  renderTasks();
});

document.getElementById("addTaskButton").addEventListener("click", () => elements.taskDialog.showModal());
document.getElementById("closeDialog").addEventListener("click", () => elements.taskDialog.close());
document.getElementById("taskForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = document.getElementById("taskName").value.trim();
  if (!name) return;
  const category = document.getElementById("taskCategory").value;
  const { data, error } = await supabase.from("planner_tasks").insert({
    user_id: currentUser.id,
    scheduled_date: selectedDate,
    task_time: document.getElementById("taskTime").value,
    title: name,
    detail: category === "college" ? "College work" : `${category[0].toUpperCase()}${category.slice(1)} time`,
    category,
    duration: document.getElementById("taskDuration").value
  }).select().single();
  if (error) {
    alert(`Could not save task: ${error.message}`);
    return;
  }
  tasks.push({ ...data, task_time: data.task_time.slice(0, 5) });
  tasks.sort((a, b) => a.task_time.localeCompare(b.task_time));
  renderTasks();
  event.target.reset();
  elements.taskDialog.close();
});

document.getElementById("addExamButton").addEventListener("click", () => elements.examDialog.showModal());
document.getElementById("closeExamDialog").addEventListener("click", () => elements.examDialog.close());
document.getElementById("examForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const { data, error } = await supabase.from("planner_exams").insert({
    user_id: currentUser.id,
    title: document.getElementById("examName").value.trim(),
    course_code: document.getElementById("examCourse").value.trim(),
    exam_date: document.getElementById("examDate").value,
    exam_time: document.getElementById("examTime").value
  }).select().single();
  if (error) {
    alert(`Could not save exam: ${error.message}`);
    return;
  }
  exams.push({ ...data, exam_time: data.exam_time.slice(0, 5) });
  exams.sort((a, b) => `${a.exam_date}${a.exam_time}`.localeCompare(`${b.exam_date}${b.exam_time}`));
  renderExams();
  event.target.reset();
  elements.examDialog.close();
});

elements.examList.addEventListener("click", async (event) => {
  const removeButton = event.target.closest(".exam-delete");
  if (!removeButton) return;
  const exam = exams.find((entry) => entry.id === removeButton.closest(".exam-item").dataset.id);
  if (!confirm(`Remove ${exam.title}?`)) return;
  const { error } = await supabase.from("planner_exams").delete().eq("id", exam.id).eq("user_id", currentUser.id);
  if (error) {
    alert(`Could not remove exam: ${error.message}`);
    return;
  }
  exams = exams.filter((entry) => entry.id !== exam.id);
  renderExams();
});

elements.goalsList.addEventListener("click", async (event) => {
  const updateButton = event.target.closest(".goal-update");
  if (!updateButton) return;
  const goal = goals.find((entry) => entry.id === updateButton.closest(".goal").dataset.id);
  const value = prompt(`Update ${goal.name} progress (${goal.unit}):`, goal.current_value);
  if (value === null) return;
  const progress = Number(value);
  if (!Number.isFinite(progress) || progress < 0) {
    alert("Enter a valid non-negative number.");
    return;
  }
  const { error } = await supabase.from("planner_goals").update({ current_value: progress })
    .eq("id", goal.id).eq("user_id", currentUser.id);
  if (error) {
    alert(`Could not update goal: ${error.message}`);
    return;
  }
  goal.current_value = progress;
  renderGoals();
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
      today: "Good morning",
      week: "Your weekly plan",
      college: "College workspace",
      exams: "Exam preparations",
      growth: "Personal development"
    };
    if (view === "today") updateDateHeading();
    else document.getElementById("pageTitle").textContent = titles[view];
  });
});

document.getElementById("filterButton").addEventListener("click", () => {
  const filters = ["all", "college", "personal", "health", "growth"];
  activeFilter = filters[(filters.indexOf(activeFilter) + 1) % filters.length];
  document.getElementById("filterButton").lastChild.textContent =
    activeFilter === "all" ? " Filter" : ` ${activeFilter[0].toUpperCase()}${activeFilter.slice(1)}`;
  renderTasks();
});

if (localStorage.getItem("daymarkTheme") === "dark") document.body.classList.add("dark");
renderWeek();

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  setAuthMessage("Add your Supabase project URL and anon key to supabase-config.js to enable the database.", true);
} else {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") showAuth();
    else if (event === "SIGNED_IN" && session?.user) void startApp(session.user);
  });
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) setAuthMessage(`Could not check your session: ${error.message}`, true);
  else if (session?.user) await startApp(session.user);
}
