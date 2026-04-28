let visits = [];
let idCounter = 1;
let selectedVisitId = null;
let currentFilterPurpose = "All";
let currentSearchText = "";

// ===== Асинхронное появление блоков =====
setTimeout(() => {
  document.getElementById("formContainer").classList.remove("hidden");
}, 1000);

setTimeout(() => {
  document.getElementById("tableContainer").classList.remove("hidden");
}, 1500);

// ===== Динамический ID кнопки регистрации =====
const btn = document.getElementById("registerBtn");
const dynamicId = "btn_register_" + Math.floor(Math.random() * 100000);
btn.id = dynamicId;
btn.innerText = "Register Visit";

// ===== Элементы формы =====
const visitorInput = document.getElementById("visitorName");
const hostInput = document.getElementById("hostEmployee");
const purposeSelect = document.getElementById("purpose");
const dateInput = document.getElementById("visitDate");

// ===== Элементы управления таблицей =====
const filterPurposeSelect = document.getElementById("filterPurpose");
const searchVisitorInput = document.getElementById("searchVisitor");
const approveBtn = document.getElementById("approveBtn");
const cancelBtn = document.getElementById("cancelBtn");
const loadingDiv = document.getElementById("loadingMessage");
const noVisitsDiv = document.getElementById("noVisitsMessage");
const tbody = document.querySelector("#visitsTable tbody");

// ===== Валидация (RU + EN) =====
function isTextValid(value) {
  return /^[A-Za-zА-Яа-яЁё\s]{3,}$/.test(value);
}

function isDateValid(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const inputDate = new Date(year, month - 1, day);
  if (isNaN(inputDate)) return false;

  if (
    inputDate.getFullYear() !== year ||
    inputDate.getMonth() !== month - 1 ||
    inputDate.getDate() !== day
  )
    return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return inputDate >= today;
}

// ===== Ошибки =====
function setError(input, errorId, containerId, message) {
  input.classList.add("error");
  let existing = document.getElementById(errorId);
  if (!existing) {
    const errorDiv = document.createElement("div");
    errorDiv.id = errorId;
    errorDiv.className = "error-text";
    errorDiv.innerText = message;
    document.getElementById(containerId).appendChild(errorDiv);
  } else {
    existing.innerText = message;
  }
}

function clearError(input, errorId) {
  input.classList.remove("error");
  const existing = document.getElementById(errorId);
  if (existing) existing.remove();
}

// ===== Проверка всей формы =====
function validateAll() {
  let isValid = true;

  if (!visitorInput.value) {
    setError(visitorInput, "visitorError", "visitorErrorContainer", "Required");
    isValid = false;
  } else if (!isTextValid(visitorInput.value)) {
    setError(
      visitorInput,
      "visitorError",
      "visitorErrorContainer",
      "Min 3 letters",
    );
    isValid = false;
  } else {
    clearError(visitorInput, "visitorError");
  }

  if (!hostInput.value) {
    setError(hostInput, "hostError", "hostErrorContainer", "Required");
    isValid = false;
  } else if (!isTextValid(hostInput.value)) {
    setError(hostInput, "hostError", "hostErrorContainer", "Min 3 letters");
    isValid = false;
  } else {
    clearError(hostInput, "hostError");
  }

  if (!purposeSelect.value) {
    setError(
      purposeSelect,
      "purposeError",
      "purposeErrorContainer",
      "Select purpose",
    );
    isValid = false;
  } else {
    clearError(purposeSelect, "purposeError");
  }

  if (!isDateValid(dateInput.value)) {
    setError(
      dateInput,
      "dateError",
      "dateErrorContainer",
      "YYYY-MM-DD & not past",
    );
    isValid = false;
  } else {
    clearError(dateInput, "dateError");
  }

  btn.disabled = !isValid;
}

// ===== Сообщение об успехе =====
function showSuccessMessage(text) {
  const container = document.getElementById("messageContainer");
  const existing = document.getElementById("successMessage");
  if (existing) existing.remove();

  const msg = document.createElement("div");
  msg.id = "successMessage";
  msg.className = "success-message";
  msg.innerHTML = `
    ${text}
    <span class="close-btn" id="closeMessage">✖</span>
  `;
  container.appendChild(msg);

  document.getElementById("closeMessage").onclick = () => msg.remove();
  setTimeout(() => {
    if (msg) msg.remove();
  }, 2500);
}

// ===== Формат даты ISO =====
function convertToISO(value) {
  const [year, month, day] = value.split("-");
  return `${year}-${month}-${day}`;
}

// ===== Рендеринг таблицы с учётом фильтров и поиска =====
function renderTable() {
  // Сбрасываем выделение
  selectedVisitId = null;

  // Применяем фильтры
  const filtered = visits.filter((v) => {
    const matchPurpose =
      currentFilterPurpose === "All" || v.purpose === currentFilterPurpose;
    const matchSearch =
      currentSearchText === "" ||
      v.visitor.toLowerCase().includes(currentSearchText.toLowerCase());
    return matchPurpose && matchSearch;
  });

  // Очищаем таблицу
  tbody.innerHTML = "";

  // Показываем сообщение, если нет данных
  if (filtered.length === 0) {
    noVisitsDiv.classList.remove("hidden");
  } else {
    noVisitsDiv.classList.add("hidden");
  }

  // Заполняем таблицу
  filtered.forEach((v) => {
    const row = document.createElement("tr");
    row.id = "table-data-" + v.id;
    row.dataset.id = v.id;
    row.innerHTML = `
      <td>${v.id}</td>
      <td>${v.visitor}</td>
      <td>${v.host}</td>
      <td>${v.date}</td>
      <td>${v.purpose}</td>
      <td>${v.status}</td>
    `;
    tbody.appendChild(row);
  });

  // Обновляем состояние кнопок действий
  updateActionButtonsState();
}

// ===== Состояние кнопок Approve / Cancel =====
function updateActionButtonsState() {
  if (selectedVisitId === null) {
    approveBtn.disabled = true;
    cancelBtn.disabled = true;
    return;
  }

  const visit = visits.find((v) => v.id === selectedVisitId);
  if (!visit) {
    approveBtn.disabled = true;
    cancelBtn.disabled = true;
    return;
  }

  const isPlanned = visit.status === "Planned";
  approveBtn.disabled = !isPlanned;
  cancelBtn.disabled = !isPlanned;
}

// ===== Добавление новой записи =====
function addVisit(visit) {
  setTimeout(() => {
    visits.push(visit);
    renderTable();
    showSuccessMessage("Visit registered successfully");
  }, 1000);
}

// ===== Регистрация визита =====
btn.addEventListener("click", () => {
  validateAll();
  if (btn.disabled) return;

  const visit = {
    id: idCounter++,
    visitor: visitorInput.value,
    host: hostInput.value,
    date: convertToISO(dateInput.value),
    purpose: purposeSelect.value,
    status: "Planned",
  };

  addVisit(visit);

  // Очистка полей формы
  visitorInput.value = "";
  hostInput.value = "";
  purposeSelect.value = "";
  dateInput.value = "";
  validateAll();
});

// ===== Обработка фильтра по цели (с задержкой) =====
filterPurposeSelect.addEventListener("change", () => {
  currentFilterPurpose = filterPurposeSelect.value;
  // Показать loading на время имитации API
  loadingDiv.classList.remove("hidden");
  noVisitsDiv.classList.add("hidden");

  setTimeout(() => {
    loadingDiv.classList.add("hidden");
    renderTable();
  }, 1000);
});

// ===== Обработка поиска по посетителю (мгновенно) =====
searchVisitorInput.addEventListener("input", () => {
  currentSearchText = searchVisitorInput.value.trim();
  renderTable();
});

// ===== Выделение строки в таблице =====
tbody.addEventListener("click", (e) => {
  const targetRow = e.target.closest("tr");
  if (!targetRow) return;

  const visitId = Number(targetRow.dataset.id);
  if (!visitId) return;

  // Если кликнули по уже выделенной – снимаем выделение
  if (selectedVisitId === visitId) {
    selectedVisitId = null;
  } else {
    selectedVisitId = visitId;
  }

  // Обновляем визуальное выделение у всех строк
  document.querySelectorAll("#visitsTable tbody tr").forEach((row) => {
    row.classList.toggle(
      "selected",
      Number(row.dataset.id) === selectedVisitId,
    );
  });

  updateActionButtonsState();
});

// ===== Обработчики кнопок Approve и Cancel =====
approveBtn.addEventListener("click", () => {
  if (approveBtn.disabled || selectedVisitId === null) return;

  // Имитация загрузки
  loadingDiv.classList.remove("hidden");
  approveBtn.disabled = true;
  cancelBtn.disabled = true;

  setTimeout(() => {
    const visit = visits.find((v) => v.id === selectedVisitId);
    if (visit) {
      visit.status = "Approved";
    }
    loadingDiv.classList.add("hidden");
    renderTable();
  }, 1500);
});

cancelBtn.addEventListener("click", () => {
  if (cancelBtn.disabled || selectedVisitId === null) return;

  loadingDiv.classList.remove("hidden");
  approveBtn.disabled = true;
  cancelBtn.disabled = true;

  setTimeout(() => {
    const visit = visits.find((v) => v.id === selectedVisitId);
    if (visit) {
      visit.status = "Cancelled";
    }
    loadingDiv.classList.add("hidden");
    renderTable();
  }, 1500);
});

// ===== События валидации формы =====
visitorInput.addEventListener("input", validateAll);
hostInput.addEventListener("input", validateAll);
purposeSelect.addEventListener("change", validateAll);
dateInput.addEventListener("input", validateAll);

// ===== Первоначальная настройка =====
validateAll();
renderTable(); // пустая таблица, фильтры по умолчанию
