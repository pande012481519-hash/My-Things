(() => {
  "use strict";

  const DB_NAME = "my-things";
  const DB_VERSION = 2;
  const STORE_NAME = "items";
  const FOLDER_STORE_NAME = "folders";
  const UNFILED_VIEW = "__unfiled__";
  const THEME_STORAGE_KEY = "my-things-theme";
  const GOOGLE_CLIENT_ID = "254711304608-cpql1jtcihpk9308r0ao9d2l4kd1thtr.apps.googleusercontent.com";
  const GOOGLE_CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";
  const GOOGLE_CALENDAR_API = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
  const MAX_CALENDAR_REMINDERS = 5;
  const dbPromise = openDatabase();
  const elements = {
    addButton: document.querySelector("#add-item-button"),
    emptyAddButton: document.querySelector("#empty-add-button"),
    dialog: document.querySelector("#item-dialog"),
    form: document.querySelector("#item-form"),
    dialogTitle: document.querySelector("#dialog-title"),
    itemId: document.querySelector("#item-id"),
    name: document.querySelector("#item-name"),
    category: document.querySelector("#item-category"),
    location: document.querySelector("#item-location"),
    purchaseDate: document.querySelector("#item-purchase-date"),
    purchasePrice: document.querySelector("#item-purchase-price"),
    currentPrice: document.querySelector("#item-current-price"),
    priceDate: document.querySelector("#item-price-date"),
    photo: document.querySelector("#item-photo"),
    photoPreview: document.querySelector("#photo-preview"),
    photoPreviewImage: document.querySelector("#photo-preview-image"),
    photoFileName: document.querySelector("#photo-file-name"),
    photoHelp: document.querySelector("#photo-help"),
    removePhotoButton: document.querySelector("#remove-photo-button"),
    notes: document.querySelector("#item-notes"),
    itemFolder: document.querySelector("#item-folder"),
    closeButton: document.querySelector("#close-dialog-button"),
    cancelButton: document.querySelector("#cancel-dialog-button"),
    saveButton: document.querySelector("#save-item-button"),
    list: document.querySelector("#item-list"),
    count: document.querySelector("#item-count"),
    search: document.querySelector("#search-input"),
    categoryFilter: document.querySelector("#category-filter"),
    emptyState: document.querySelector("#empty-state"),
    emptyTitle: document.querySelector("#empty-title"),
    emptyCopy: document.querySelector("#empty-copy"),
    notice: document.querySelector("#notice"),
    themeSelect: document.querySelector("#theme-select"),
    themeColor: document.querySelector("#theme-color"),
    overdueList: document.querySelector("#overdue-list"),
    upcomingList: document.querySelector("#upcoming-list"),
    overdueCount: document.querySelector("#overdue-count"),
    upcomingCount: document.querySelector("#upcoming-count"),
    calendarStatus: document.querySelector("#calendar-status"),
    calendarConnectButton: document.querySelector("#calendar-connect-button"),
    calendarSyncButton: document.querySelector("#calendar-sync-button"),
    calendarDisconnectButton: document.querySelector("#calendar-disconnect-button"),
    exportButton: document.querySelector("#export-button"),
    importButton: document.querySelector("#import-button"),
    importFile: document.querySelector("#import-file"),
    collectionTitle: document.querySelector("#collection-title-text"),
    folderBreadcrumbs: document.querySelector("#folder-breadcrumbs"),
    folderList: document.querySelector("#folder-list"),
    allThingsButton: document.querySelector("#all-things-button"),
    unfiledButton: document.querySelector("#unfiled-button"),
    unfiledCount: document.querySelector("#unfiled-count"),
    folderSearchContext: document.querySelector("#folder-search-context"),
    createFolderButton: document.querySelector("#create-folder-button"),
    createSubfolderButton: document.querySelector("#create-subfolder-button"),
    bulkMoveControls: document.querySelector("#bulk-move-controls"),
    selectedItemCount: document.querySelector("#selected-item-count"),
    bulkFolderSelect: document.querySelector("#bulk-folder-select"),
    moveItemsButton: document.querySelector("#move-items-button"),
    clearSelectionButton: document.querySelector("#clear-selection-button"),
    folderDialog: document.querySelector("#folder-dialog"),
    folderForm: document.querySelector("#folder-form"),
    folderDialogTitle: document.querySelector("#folder-dialog-title"),
    folderName: document.querySelector("#folder-name"),
    folderParentSelect: document.querySelector("#folder-parent-select"),
    closeFolderDialogButton: document.querySelector("#close-folder-dialog-button"),
    cancelFolderDialogButton: document.querySelector("#cancel-folder-dialog-button"),
    saveFolderButton: document.querySelector("#save-folder-button"),
    detailsDialog: document.querySelector("#details-dialog"),
    detailsTitle: document.querySelector("#details-title"),
    detailsSubtitle: document.querySelector("#details-subtitle"),
    detailsAbout: document.querySelector("#details-about"),
    detailsTasks: document.querySelector("#details-tasks"),
    detailsHistory: document.querySelector("#details-history"),
    closeDetailsButton: document.querySelector("#close-details-button"),
    editDetailsButton: document.querySelector("#edit-details-button"),
    addTaskButton: document.querySelector("#add-task-button"),
    taskDialog: document.querySelector("#task-dialog"),
    taskForm: document.querySelector("#task-form"),
    taskDialogTitle: document.querySelector("#task-dialog-title"),
    taskId: document.querySelector("#task-id"),
    taskName: document.querySelector("#task-name"),
    taskStartDate: document.querySelector("#task-start-date"),
    taskFirstDueDate: document.querySelector("#task-first-due-date"),
    taskInterval: document.querySelector("#task-interval"),
    taskUnit: document.querySelector("#task-unit"),
    reminderTimes: document.querySelector("#reminder-times"),
    addReminderButton: document.querySelector("#add-reminder-button"),
    closeTaskButton: document.querySelector("#close-task-button"),
    cancelTaskButton: document.querySelector("#cancel-task-button"),
    saveTaskButton: document.querySelector("#save-task-button"),
    completionDialog: document.querySelector("#completion-dialog"),
    completionForm: document.querySelector("#completion-form"),
    completionTaskName: document.querySelector("#completion-task-name"),
    completionDate: document.querySelector("#completion-date"),
    completionError: document.querySelector("#completion-error"),
    closeCompletionButton: document.querySelector("#close-completion-button"),
    cancelCompletionButton: document.querySelector("#cancel-completion-button"),
    saveCompletionButton: document.querySelector("#save-completion-button")
  };

  let items = [];
  let folders = [];
  let currentFolderId = null;
  let selectedItemIds = new Set();
  let folderDialogMode = "create";
  let editingFolderId = null;
  let currentPhoto = null;
  let removeCurrentPhoto = false;
  let selectedPhotoUrl = null;
  let cardPhotoUrls = [];
  let activeItemId = null;
  let completionReturnToDetails = false;
  let googleIdentityPromise = null;
  let googleTokenClient = null;
  let googleAccessToken = null;
  let googleTokenExpiresAt = 0;
  let calendarSyncInProgress = false;
  let tokenExpiryTimer = null;

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("This browser does not support IndexedDB, so items cannot be saved."));
        return;
      }
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
        if (!database.objectStoreNames.contains(FOLDER_STORE_NAME)) {
          database.createObjectStore(FOLDER_STORE_NAME, { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Could not open your local item database."));
      request.onblocked = () => reject(new Error("The item database is busy. Close other My Things tabs and try again."));
    });
  }

  async function storeRequest(mode, operation, storeName = STORE_NAME) {
    const database = await dbPromise;
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = operation(transaction.objectStore(storeName));
      let result;
      request.onsuccess = () => { result = request.result; };
      request.onerror = () => reject(request.error || new Error("The item could not be saved."));
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error || new Error("The item could not be saved."));
      transaction.onabort = () => reject(transaction.error || new Error("The item could not be saved."));
    });
  }

  async function updateStores(storeNames, operation) {
    const database = await dbPromise;
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(storeNames, "readwrite");
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error("Your changes could not be saved."));
      transaction.onabort = () => reject(transaction.error || new Error("Your changes could not be saved."));
      try {
        operation(transaction);
      } catch (error) {
        transaction.abort();
        reject(error);
      }
    });
  }

  function notify(message) {
    elements.notice.textContent = message;
    elements.notice.hidden = false;
  }

  function clearNotice() {
    elements.notice.textContent = "";
    elements.notice.hidden = true;
  }

  function setCalendarStatus(message, state) {
    elements.calendarStatus.textContent = message;
    elements.calendarStatus.setAttribute("role", state === "error" ? "alert" : "status");
    elements.calendarStatus.setAttribute("aria-live", state === "error" ? "assertive" : "polite");
    if (state) elements.calendarStatus.dataset.state = state;
    else delete elements.calendarStatus.dataset.state;
  }

  function googleErrorMessage(error) {
    if (error && typeof error.message === "string" && error.message) return error.message;
    if (typeof error === "string" && error) return error;
    return "An unexpected error occurred.";
  }

  function isGoogleCalendarConnected() {
    return Boolean(googleAccessToken && googleTokenExpiresAt > Date.now());
  }

  function updateCalendarButtons() {
    const connected = isGoogleCalendarConnected();
    elements.calendarConnectButton.hidden = connected;
    elements.calendarSyncButton.hidden = !connected;
    elements.calendarDisconnectButton.hidden = !connected;
    elements.calendarSyncButton.disabled = calendarSyncInProgress;
    elements.calendarDisconnectButton.disabled = calendarSyncInProgress;
  }

  function loadGoogleIdentityServices() {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) {
      return Promise.resolve();
    }
    if (googleIdentityPromise) return googleIdentityPromise;
    googleIdentityPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onerror = () => {
        googleIdentityPromise = null;
        reject(new Error("Google sign-in could not be loaded. Check your internet connection and try again."));
      };
      script.onload = () => {
        if (window.google && window.google.accounts && window.google.accounts.oauth2) resolve();
        else {
          googleIdentityPromise = null;
          reject(new Error("Google sign-in did not finish loading. Please try again."));
        }
      };
      document.head.append(script);
    });
    return googleIdentityPromise;
  }

  function requestGoogleAccessToken(prompt) {
    return new Promise((resolve, reject) => {
      googleTokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: GOOGLE_CALENDAR_SCOPE,
        callback: (response) => {
          if (response.error) {
            reject(new Error(response.error_description || response.error));
            return;
          }
          if (!response.access_token) {
            reject(new Error("Google did not return an access token."));
            return;
          }
          if (response.scope && !response.scope.split(/\s+/).includes(GOOGLE_CALENDAR_SCOPE)) {
            reject(new Error("Google did not grant the Calendar events permission."));
            return;
          }
          resolve(response);
        },
        error_callback: (error) => {
          reject(new Error(error.message || "Google sign-in was closed before it finished."));
        }
      });
      googleTokenClient.requestAccessToken(prompt ? { prompt } : {});
    });
  }

  function expireGoogleSession(message) {
    googleAccessToken = null;
    googleTokenExpiresAt = 0;
    if (tokenExpiryTimer) window.clearTimeout(tokenExpiryTimer);
    tokenExpiryTimer = null;
    updateCalendarButtons();
    setCalendarStatus(message || "Google sign-in expired. Reconnect, then choose Sync now. Your local changes are safe.", "error");
  }

  async function connectGoogleCalendar() {
    if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
      try {
        await loadGoogleIdentityServices();
        setCalendarStatus("Google sign-in is ready. Click Connect Google Calendar again to continue.");
      } catch (error) {
        setCalendarStatus(`Could not load Google sign-in: ${googleErrorMessage(error)}`, "error");
      }
      return;
    }
    try {
      setCalendarStatus("Waiting for Google sign-in…");
      const response = await requestGoogleAccessToken("consent");
      googleAccessToken = response.access_token;
      googleTokenExpiresAt = Date.now() + Number(response.expires_in || 3600) * 1000;
      if (tokenExpiryTimer) window.clearTimeout(tokenExpiryTimer);
      tokenExpiryTimer = window.setTimeout(() => expireGoogleSession(), Math.max(0, googleTokenExpiresAt - Date.now()));
      updateCalendarButtons();
      setCalendarStatus("Connected. Syncing your maintenance tasks…");
      await syncAllTasks();
    } catch (error) {
      updateCalendarButtons();
      const message = googleErrorMessage(error);
      if (/popup(?: window)? closed|popup_closed/i.test(message)) {
        setCalendarStatus("Google sign-in was closed before authorization completed. If the sign-in window did not open, allow pop-ups for this site and try again.", "error");
      } else {
        setCalendarStatus(`Could not connect to Google Calendar: ${message}`, "error");
      }
    }
  }

  function disconnectGoogleCalendar() {
    const token = googleAccessToken;
    googleAccessToken = null;
    googleTokenExpiresAt = 0;
    if (tokenExpiryTimer) window.clearTimeout(tokenExpiryTimer);
    tokenExpiryTimer = null;
    updateCalendarButtons();
    setCalendarStatus("Disconnected. Your saved task links and local changes are kept.");
    if (token && window.google && window.google.accounts && window.google.accounts.oauth2) {
      window.google.accounts.oauth2.revoke(token, (response) => {
        if (response && response.error) {
          setCalendarStatus("Disconnected here, but Google could not revoke access. Your saved tasks are unchanged.", "error");
        }
      });
    }
  }

  function calendarApiError(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
  }

  async function calendarRequest(method, eventId, body, queryParams) {
    if (!isGoogleCalendarConnected()) {
      throw calendarApiError(401, "Google sign-in expired. Reconnect and try again.");
    }
    const baseUrl = eventId
      ? `${GOOGLE_CALENDAR_API}/${encodeURIComponent(eventId)}`
      : GOOGLE_CALENDAR_API;
    const query = queryParams && queryParams.toString();
    const url = query ? `${baseUrl}?${query}` : baseUrl;
    const response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${googleAccessToken}`,
        ...(body ? { "Content-Type": "application/json" } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const text = response.status === 204 ? "" : await response.text();
    let result = null;
    if (text) {
      try {
        result = JSON.parse(text);
      } catch {
        result = null;
      }
    }
    if (!response.ok) {
      const message = result && result.error && result.error.message
        ? result.error.message
        : `Google Calendar returned HTTP ${response.status}.`;
      throw calendarApiError(response.status, message);
    }
    return result;
  }

  async function listCalendarEvents(parameters) {
    const events = [];
    let pageToken = null;
    do {
      const query = new URLSearchParams(parameters);
      query.set("maxResults", "2500");
      query.set("showDeleted", "false");
      if (pageToken) query.set("pageToken", pageToken);
      const result = await calendarRequest("GET", null, null, query);
      events.push(...(Array.isArray(result && result.items) ? result.items : []));
      pageToken = result && result.nextPageToken || null;
    } while (pageToken);
    return events;
  }

  function newCalendarEventId() {
    const hex = makeId().replace(/[^0-9a-f]/gi, "").toLowerCase();
    return `mt${hex}`;
  }

  function calendarEventIdForTask(task) {
    const key = `${task.id}|${task.calendarGeneration || 0}|${task.lastCompletedAt || task.startDate}`;
    let hash = 2166136261;
    for (let index = 0; index < key.length; index += 1) {
      hash = Math.imul(hash ^ key.charCodeAt(index), 16777619) >>> 0;
    }
    const taskHex = String(task.id).toLowerCase().replace(/[^0-9a-f]/g, "").slice(0, 40);
    return `mt${taskHex}${hash.toString(16).padStart(8, "0")}`;
  }

  function calendarTimeZone() {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  }

  function formatCalendarDateTime(value) {
    const offset = -value.getTimezoneOffset();
    const sign = offset >= 0 ? "+" : "-";
    const absoluteOffset = Math.abs(offset);
    return `${dateString(value)}T${String(value.getHours()).padStart(2, "0")}:${String(value.getMinutes()).padStart(2, "0")}:00${sign}${String(Math.floor(absoluteOffset / 60)).padStart(2, "0")}:${String(absoluteOffset % 60).padStart(2, "0")}`;
  }

  function calendarRecurrenceRule(task, dueDate) {
    const start = dateFromString(dueDate);
    const interval = Number(task.interval);
    if (task.unit === "days") return `RRULE:FREQ=DAILY;INTERVAL=${interval}`;
    if (task.unit === "weeks") return `RRULE:FREQ=WEEKLY;INTERVAL=${interval}`;
    const anchorDay = scheduleAnchorDay(task);
    const monthDayRule = anchorDay <= 28
      ? `BYMONTHDAY=${anchorDay}`
      : `BYMONTHDAY=${anchorDay},-1;BYSETPOS=1`;
    if (task.unit === "months") return `RRULE:FREQ=MONTHLY;INTERVAL=${interval};${monthDayRule}`;
    return `RRULE:FREQ=YEARLY;INTERVAL=${interval};BYMONTH=${start.getUTCMonth() + 1};${monthDayRule}`;
  }

  function buildCalendarEvent(item, task, eventId) {
    const reminderTimes = [...new Set(task.reminderTimes || [])].sort();
    if (reminderTimes.length > MAX_CALENDAR_REMINDERS) {
      throw new Error(`“${task.name}” has more than 5 reminder times. Google Calendar allows up to 5 popup reminders per task.`);
    }
    const dueDate = taskDueDate(task);
    const date = dateFromString(dueDate);
    const timeParts = (reminderTimes[reminderTimes.length - 1] || "09:00").split(":").map(Number);
    const startTime = new Date(
      date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), timeParts[0], timeParts[1]
    );
    const endTime = new Date(startTime.getTime() + 15 * 60000);
    const eventMinutes = timeParts[0] * 60 + timeParts[1];
    const overrides = reminderTimes.map((time) => {
      const [hour, minute] = time.split(":").map(Number);
      return { method: "popup", minutes: eventMinutes - (hour * 60 + minute) };
    });
    return {
      id: eventId,
      summary: `${task.name} — ${item.name}`,
      description: `Maintenance task for ${item.name}. Repeat: ${intervalLabel(task)}.`,
      start: { dateTime: formatCalendarDateTime(startTime), timeZone: calendarTimeZone() },
      end: { dateTime: formatCalendarDateTime(endTime), timeZone: calendarTimeZone() },
      recurrence: [calendarRecurrenceRule(task, dueDate)],
      reminders: { useDefault: false, overrides },
      extendedProperties: {
        private: {
          myThingsItemId: item.id,
          myThingsTaskId: task.id,
          myThingsGeneration: String(task.calendarGeneration || 0)
        }
      }
    };
  }

  function applyTheme(theme, persist) {
    const preference = ["light", "dark", "auto"].includes(theme) ? theme : "auto";
    const followsDark = preference === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = preference === "dark" || followsDark;
    document.documentElement.dataset.theme = preference;
    document.documentElement.dataset.colorScheme = isDark ? "dark" : "light";
    elements.themeSelect.value = preference;
    elements.themeColor.content = isDark ? "#141b17" : "#f5f4ef";
    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, preference);
      } catch (error) {
        notify(`Could not remember your theme choice: ${error.message}`);
      }
    }
  }

  function initializeTheme() {
    let savedPreference = "auto";
    try {
      savedPreference = localStorage.getItem(THEME_STORAGE_KEY) || "auto";
    } catch (error) {
      notify(`Could not read your saved theme choice: ${error.message}`);
    }
    applyTheme(savedPreference, false);
  }

  async function requestPersistentStorage() {
    const storage = navigator.storage;
    if (!storage || typeof storage.persist !== "function") {
      notify("This browser cannot request persistent storage. Your data remains in IndexedDB; export backups regularly.");
      return;
    }
    try {
      if (typeof storage.persisted === "function" && await storage.persisted()) return;
      if (!await storage.persist()) {
        notify("The browser did not grant persistent storage. Your data remains in IndexedDB, but exporting backups is recommended.");
      }
    } catch (error) {
      notify(`Could not request persistent storage: ${error.message}. Your data remains in IndexedDB; export backups regularly.`);
    }
  }

  async function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) {
      notify("Offline installation is not supported by this browser.");
      return;
    }
    try {
      await navigator.serviceWorker.register("./service-worker.js");
    } catch (error) {
      notify(`Could not enable offline support: ${error.message}`);
    }
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (elements.themeSelect.value === "auto") applyTheme("auto", false);
    });
  }

  function makeId() {
    return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function dateString(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function dateKey(date) {
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
  }

  function dateFromString(value) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }

  function todayString() {
    return dateString(new Date());
  }

  function formatDate(value) {
    if (!value) return "Not set";
    const date = dateFromString(value);
    return Number.isNaN(date.getTime()) ? "Not set" : new Intl.DateTimeFormat(undefined, {
      year: "numeric", month: "short", day: "numeric", timeZone: "UTC"
    }).format(date);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    })[character]);
  }

  function formatPrice(value) {
    if (value === "" || value === null || value === undefined) return "—";
    return new Intl.NumberFormat("id-ID", {
      style: "currency", currency: "IDR", maximumFractionDigits: 0
    }).format(Number(value));
  }

  function itemAge(dateStringValue) {
    if (!dateStringValue) return "";
    const start = new Date(`${dateStringValue}T00:00:00`);
    const today = new Date();
    if (Number.isNaN(start.getTime()) || start > today) return "";
    let years = today.getFullYear() - start.getFullYear();
    let months = today.getMonth() - start.getMonth();
    if (today.getDate() < start.getDate()) months -= 1;
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    if (years === 0 && months === 0) return "Purchased less than a month ago";
    const parts = [];
    if (years > 0) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
    if (months > 0) parts.push(`${months} ${months === 1 ? "month" : "months"}`);
    return `Owned for ${parts.join(", ")}`;
  }

  function itemTasks(item) {
    return Array.isArray(item.tasks) ? item.tasks : [];
  }

  function itemHistory(item) {
    return Array.isArray(item.serviceHistory) ? item.serviceHistory : [];
  }

  function intervalLabel(task) {
    return `Every ${task.interval} ${task.unit.replace(/s$/, task.interval === 1 ? "" : "s")}`;
  }

  function effectiveLastDoneDate(task) {
    return task.lastCompletedAt && task.lastCompletedAt > task.startDate
      ? task.lastCompletedAt
      : task.startDate;
  }

  function scheduleAnchorDay(task) {
    if (!task.lastCompletedAt && isValidDate(task.firstDueDate)) {
      return dateFromString(task.firstDueDate).getUTCDate();
    }
    if (Number.isInteger(task.anchorDay) && task.anchorDay >= 1 && task.anchorDay <= 31) {
      return task.anchorDay;
    }
    const startDate = dateFromString(task.startDate);
    if (!task.lastCompletedAt || task.lastCompletedAt <= task.startDate) return startDate.getUTCDate();
    const completedDate = dateFromString(task.lastCompletedAt);
    const completedDay = completedDate.getUTCDate();
    const lastDay = new Date(Date.UTC(
      completedDate.getUTCFullYear(), completedDate.getUTCMonth() + 1, 0
    )).getUTCDate();
    return completedDay === lastDay && startDate.getUTCDate() > completedDay
      ? startDate.getUTCDate()
      : completedDay;
  }

  function addInterval(baseDate, task, anchorDay) {
    const start = dateFromString(baseDate);
    if (task.unit === "days" || task.unit === "weeks") {
      const days = task.interval * (task.unit === "weeks" ? 7 : 1);
      return dateKey(new Date(start.getTime() + days * 86400000));
    }
    const monthOffset = task.interval * (task.unit === "years" ? 12 : 1);
    const absoluteMonth = start.getUTCFullYear() * 12 + start.getUTCMonth() + monthOffset;
    const year = Math.floor(absoluteMonth / 12);
    const month = absoluteMonth % 12;
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return dateKey(new Date(Date.UTC(year, month, Math.min(anchorDay, lastDay))));
  }

  function taskDueDate(task) {
    if (!task.lastCompletedAt && isValidDate(task.firstDueDate)) return task.firstDueDate;
    return addInterval(effectiveLastDoneDate(task), task, scheduleAnchorDay(task));
  }

  function getSchedules() {
    return items.flatMap((item) => itemTasks(item).map((task) => ({
      item, task, dueDate: taskDueDate(task)
    })));
  }

  function updateCategoryOptions() {
    const previous = elements.categoryFilter.value;
    const categories = [...new Set(items.map((item) => item.category.trim()).filter(Boolean))]
      .sort((left, right) => left.localeCompare(right));
    elements.categoryFilter.innerHTML = '<option value="">All categories</option>';
    categories.forEach((category) => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      elements.categoryFilter.append(option);
    });
    if (categories.includes(previous)) elements.categoryFilter.value = previous;
  }

  function getFolder(folderId) {
    return folders.find((folder) => folder.id === folderId) || null;
  }

  function folderPath(folderId) {
    const path = [];
    const seen = new Set();
    let folder = getFolder(folderId);
    while (folder && !seen.has(folder.id)) {
      seen.add(folder.id);
      path.unshift(folder);
      folder = getFolder(folder.parentId);
    }
    return path;
  }

  function folderLabel(folderId) {
    const path = folderPath(folderId);
    return path.length ? path.map((folder) => folder.name).join(" / ") : "Unfiled";
  }

  function childFolders(parentId) {
    return folders.filter((folder) => (folder.parentId || null) === (parentId || null))
      .sort((left, right) => left.name.localeCompare(right.name));
  }

  function descendantFolderIds(folderId) {
    const descendants = new Set([folderId]);
    let foundChild = true;
    while (foundChild) {
      foundChild = false;
      folders.forEach((folder) => {
        if (descendants.has(folder.parentId) && !descendants.has(folder.id)) {
          descendants.add(folder.id);
          foundChild = true;
        }
      });
    }
    return descendants;
  }

  function appendFolderOptions(select, parentId, excludedIds, depth, visited) {
    childFolders(parentId).forEach((folder) => {
      if (excludedIds.has(folder.id) || visited.has(folder.id)) return;
      const option = document.createElement("option");
      option.value = folder.id;
      option.textContent = `${"  ".repeat(depth)}${folder.name}`;
      select.append(option);
      const nextVisited = new Set(visited);
      nextVisited.add(folder.id);
      appendFolderOptions(select, folder.id, excludedIds, depth + 1, nextVisited);
    });
  }

  function populateFolderSelect(select, selectedValue, includeUnfiled, excludedIds = new Set()) {
    select.replaceChildren();
    const emptyOption = document.createElement("option");
    emptyOption.value = "";
    emptyOption.textContent = includeUnfiled ? "Unfiled" : "Top level";
    select.append(emptyOption);
    appendFolderOptions(select, null, excludedIds, 0, new Set());
    if (selectedValue && !excludedIds.has(selectedValue) && getFolder(selectedValue)) {
      select.value = selectedValue;
    } else {
      select.value = "";
    }
  }

  function setFolderView(folderId) {
    if (folderId !== null && folderId !== UNFILED_VIEW && !getFolder(folderId)) folderId = null;
    currentFolderId = folderId;
    elements.search.value = "";
    selectedItemIds.clear();
    render();
  }

  function addPathButton(container, label, folderId, isCurrent) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "folder-crumb";
    button.textContent = label;
    if (isCurrent) {
      button.setAttribute("aria-current", "page");
      button.disabled = true;
    } else {
      button.addEventListener("click", () => setFolderView(folderId));
    }
    container.append(button);
  }

  function renderBreadcrumbs(searchTerm) {
    elements.folderBreadcrumbs.replaceChildren();
    if (searchTerm) {
      addPathButton(elements.folderBreadcrumbs, "All things", null, false);
      const separator = document.createElement("span");
      separator.textContent = "›";
      separator.setAttribute("aria-hidden", "true");
      elements.folderBreadcrumbs.append(separator);
      addPathButton(elements.folderBreadcrumbs, "Search results", null, true);
      return;
    }
    if (currentFolderId === UNFILED_VIEW) {
      addPathButton(elements.folderBreadcrumbs, "All things", null, false);
      const separator = document.createElement("span");
      separator.textContent = "›";
      separator.setAttribute("aria-hidden", "true");
      elements.folderBreadcrumbs.append(separator);
      addPathButton(elements.folderBreadcrumbs, "Unfiled", UNFILED_VIEW, true);
      return;
    }
    addPathButton(elements.folderBreadcrumbs, "All things", null, currentFolderId === null);
    folderPath(currentFolderId).forEach((folder, index, path) => {
      const separator = document.createElement("span");
      separator.textContent = "›";
      separator.setAttribute("aria-hidden", "true");
      elements.folderBreadcrumbs.append(separator);
      addPathButton(elements.folderBreadcrumbs, folder.name, folder.id, index === path.length - 1);
    });
  }

  function createFolderAction(label, action, folder) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "text-button folder-action";
    button.textContent = label;
    button.addEventListener("click", () => action(folder));
    return button;
  }

  function renderFolderBrowser(searchTerm) {
    renderBreadcrumbs(searchTerm);
    elements.folderList.replaceChildren();
    const browsingFolder = currentFolderId !== null && currentFolderId !== UNFILED_VIEW;
    elements.createSubfolderButton.hidden = !browsingFolder;
    elements.folderSearchContext.hidden = !searchTerm;
    if (currentFolderId === UNFILED_VIEW) elements.unfiledButton.setAttribute("aria-current", "page");
    else elements.unfiledButton.removeAttribute("aria-current");
    if (!searchTerm && currentFolderId === null) elements.allThingsButton.setAttribute("aria-current", "page");
    else elements.allThingsButton.removeAttribute("aria-current");
    const visibleFolders = searchTerm || currentFolderId === UNFILED_VIEW
      ? []
      : childFolders(browsingFolder ? currentFolderId : null);
    visibleFolders.forEach((folder) => {
      const tile = document.createElement("article");
      tile.className = "folder-card";
      const open = document.createElement("button");
      open.type = "button";
      open.className = "folder-open";
      open.setAttribute("aria-label", `Open folder ${folder.name}`);
      const icon = document.createElement("span");
      icon.className = "folder-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = "▰";
      const info = document.createElement("span");
      info.className = "folder-info";
      const name = document.createElement("strong");
      name.textContent = folder.name;
      const count = document.createElement("small");
      const itemCount = items.filter((item) => item.folderId === folder.id).length;
      const subfolderCount = childFolders(folder.id).length;
      count.textContent = `${itemCount} item${itemCount === 1 ? "" : "s"} · ${subfolderCount} subfolder${subfolderCount === 1 ? "" : "s"}`;
      info.append(name, count);
      open.append(icon, info);
      open.addEventListener("click", () => setFolderView(folder.id));
      const actions = document.createElement("div");
      actions.className = "folder-actions";
      actions.append(
        createFolderAction("Add subfolder", (entry) => openFolderDialog("create", null, entry.id), folder),
        createFolderAction("Rename", (entry) => openFolderDialog("rename", entry), folder),
        createFolderAction("Move", (entry) => openFolderDialog("move", entry), folder),
        createFolderAction("Delete", deleteFolder, folder)
      );
      tile.append(open, actions);
      elements.folderList.append(tile);
    });
  }

  function renderBulkMoveControls() {
    const selectedCount = selectedItemIds.size;
    elements.bulkMoveControls.hidden = selectedCount === 0;
    elements.selectedItemCount.textContent = `${selectedCount} item${selectedCount === 1 ? "" : "s"} selected`;
    const previous = elements.bulkFolderSelect.value;
    populateFolderSelect(elements.bulkFolderSelect, previous, true);
  }

  function renderSchedules() {
    const today = todayString();
    const schedules = getSchedules();
    const overdue = schedules.filter((entry) => entry.dueDate < today)
      .sort((left, right) => left.dueDate.localeCompare(right.dueDate));
    const upcoming = schedules.filter((entry) => entry.dueDate >= today)
      .sort((left, right) => left.dueDate.localeCompare(right.dueDate));
    elements.overdueCount.textContent = String(overdue.length);
    elements.upcomingCount.textContent = String(upcoming.length);
    renderScheduleList(elements.overdueList, overdue, true);
    renderScheduleList(elements.upcomingList, upcoming.slice(0, 8), false);
  }

  function renderScheduleList(container, entries, isOverdue) {
    container.replaceChildren();
    if (entries.length === 0) {
      const empty = document.createElement("p");
      empty.className = "schedule-empty";
      empty.textContent = isOverdue ? "Nothing overdue. Nice work!" : "No tasks scheduled yet.";
      container.append(empty);
      return;
    }
    entries.forEach(({ item, task, dueDate }) => {
      const row = document.createElement("article");
      row.className = `schedule-row${isOverdue ? " schedule-row-overdue" : ""}`;
      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = task.name;
      const itemName = document.createElement("span");
      itemName.textContent = item.name;
      const date = document.createElement("span");
      date.className = "schedule-date";
      date.textContent = isOverdue ? `Overdue · ${formatDate(dueDate)}` : `Next due ${formatDate(dueDate)}`;
      info.append(name, itemName, date);
      const buttons = document.createElement("div");
      buttons.className = "schedule-actions";
      const viewButton = document.createElement("button");
      viewButton.type = "button";
      viewButton.className = "text-button";
      viewButton.textContent = "View";
      viewButton.addEventListener("click", () => openDetails(item.id));
      buttons.append(viewButton);
      if (isOverdue || dueDate === todayString()) {
        const doneButton = document.createElement("button");
        doneButton.type = "button";
        doneButton.className = "text-button";
        doneButton.textContent = "Mark done";
        doneButton.addEventListener("click", () => completeTask(item.id, task.id));
        buttons.append(doneButton);
      }
      row.append(info, buttons);
      container.append(row);
    });
  }

  function normalizeSearchText(value) {
    return (value == null ? "" : String(value))
      .normalize("NFKC")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  function render() {
    cardPhotoUrls.forEach((url) => URL.revokeObjectURL(url));
    cardPhotoUrls = [];
    const searchTerm = normalizeSearchText(elements.search.value);
    const category = elements.categoryFilter.value;
    const filtered = items.filter((item) => {
      const searchableText = [
        item.name,
        item.location,
        item.category,
        folderLabel(item.folderId)
      ].map(normalizeSearchText).join(" ");
      const matchesSearch = searchableText.includes(searchTerm);
      const matchesFolder = searchTerm || currentFolderId === null
        || (currentFolderId === UNFILED_VIEW ? !item.folderId : item.folderId === currentFolderId);
      const matchesCategory = searchTerm || !category || item.category === category;
      return matchesSearch && matchesFolder && matchesCategory;
    });
    selectedItemIds = new Set([...selectedItemIds].filter((id) => items.some((item) => item.id === id)));
    elements.count.textContent = String(filtered.length);
    elements.collectionTitle.textContent = searchTerm
      ? "Search results"
      : currentFolderId === null ? "All things"
        : currentFolderId === UNFILED_VIEW ? "Unfiled" : getFolder(currentFolderId).name;
    elements.list.replaceChildren();
    renderFolderBrowser(searchTerm);
    elements.unfiledCount.textContent = String(items.filter((item) => !item.folderId).length);
    renderBulkMoveControls();
    elements.emptyState.classList.toggle("visible", filtered.length === 0);
    if (items.length === 0) {
      elements.emptyTitle.textContent = "A little space for your favorite things.";
      elements.emptyCopy.textContent = "Add your first item to get started. Your collection will be waiting here whenever you come back.";
    } else {
      elements.emptyTitle.textContent = searchTerm ? "No items match your search." : "This view has no items yet.";
      elements.emptyCopy.textContent = searchTerm
        ? "Search covers all folders. Try another name, category, location, or folder."
        : "Try another folder or add something new to your collection.";
    }
    if (filtered.length > 0) {
      const fragment = document.createDocumentFragment();
      filtered.forEach((item) => fragment.append(createCard(item)));
      elements.list.append(fragment);
    }
    renderSchedules();
  }

  function createCard(item) {
    const card = document.createElement("article");
    card.className = "item-card";
    const imageWrap = document.createElement("div");
    imageWrap.className = "item-image-wrap";
    if (item.photo instanceof Blob && item.photo.size > 0) {
      const image = document.createElement("img");
      const url = URL.createObjectURL(item.photo);
      cardPhotoUrls.push(url);
      image.src = url;
      image.alt = item.name;
      image.className = "item-image";
      imageWrap.append(image);
    } else {
      const placeholder = document.createElement("div");
      placeholder.className = "item-placeholder";
      const letter = document.createElement("span");
      letter.className = "placeholder-letter";
      letter.textContent = item.name.trim().charAt(0).toLocaleUpperCase() || "?";
      placeholder.append(letter);
      imageWrap.append(placeholder);
    }
    if (item.category) {
      const category = document.createElement("span");
      category.className = "item-category";
      category.textContent = item.category;
      imageWrap.append(category);
    }
    const content = document.createElement("div");
    content.className = "item-content";
    const titleRow = document.createElement("div");
    titleRow.className = "item-title-row";
    const title = document.createElement("h3");
    title.className = "item-title";
    title.textContent = item.name;
    const menu = document.createElement("div");
    menu.className = "card-menu";
    const details = document.createElement("button");
    details.type = "button";
    details.className = "icon-button";
    details.setAttribute("aria-label", `View ${item.name} details`);
    details.title = "View details";
    details.textContent = "↗";
    details.addEventListener("click", () => openDetails(item.id));
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "icon-button";
    edit.setAttribute("aria-label", `Edit ${item.name}`);
    edit.title = "Edit item";
    edit.textContent = "✎";
    edit.addEventListener("click", () => openForm(item));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "icon-button";
    remove.setAttribute("aria-label", `Delete ${item.name}`);
    remove.title = "Delete item";
    remove.textContent = "×";
    remove.addEventListener("click", () => deleteItem(item));
    menu.append(details, edit, remove);
    const selection = document.createElement("input");
    selection.type = "checkbox";
    selection.className = "item-select";
    selection.checked = selectedItemIds.has(item.id);
    selection.setAttribute("aria-label", `Select ${item.name} to move`);
    selection.addEventListener("change", () => {
      if (selection.checked) selectedItemIds.add(item.id);
      else selectedItemIds.delete(item.id);
      renderBulkMoveControls();
    });
    menu.append(selection);
    titleRow.append(title, menu);
    const location = document.createElement("p");
    location.className = "location-line";
    location.innerHTML = `<span class="location-pin" aria-hidden="true">⌖</span>${item.location ? escapeHtml(item.location) : "No storage location"}`;
    const folderLine = document.createElement("p");
    folderLine.className = "item-folder";
    folderLine.textContent = folderLabel(item.folderId);
    const taskSummary = document.createElement("p");
    taskSummary.className = "task-summary";
    const taskCount = itemTasks(item).length;
    taskSummary.textContent = taskCount ? `${taskCount} maintenance ${taskCount === 1 ? "task" : "tasks"}` : "No maintenance tasks yet";
    content.append(titleRow, location, folderLine, taskSummary);
    const age = itemAge(item.purchaseDate);
    if (age) {
      const ageLine = document.createElement("p");
      ageLine.className = "item-age";
      ageLine.textContent = age;
      content.append(ageLine);
    }
    card.append(imageWrap, content);
    return card;
  }

  async function refreshItems() {
    const records = await storeRequest("readonly", (store) => store.getAll());
    folders = await storeRequest("readonly", (store) => store.getAll(), FOLDER_STORE_NAME);
    const validFolderIds = new Set(folders.map((folder) => folder.id));
    items = records.map((item) => ({
      ...item,
      category: item.category || "",
      location: item.location || "",
      folderId: validFolderIds.has(item.folderId) ? item.folderId : null,
      tasks: itemTasks(item),
      serviceHistory: itemHistory(item)
    })).sort((left, right) => (right.updatedAt || 0) - (left.updatedAt || 0));
    if (currentFolderId !== null && currentFolderId !== UNFILED_VIEW && !getFolder(currentFolderId)) {
      currentFolderId = null;
    }
    updateCategoryOptions();
    render();
    if (activeItemId && elements.detailsDialog.open) renderDetails(activeItemId);
  }

  async function persistTaskCalendarState(itemId, taskId, taskUpdate) {
    const item = items.find((entry) => entry.id === itemId);
    if (!item) throw new Error("The item was not found in your saved collection.");
    const taskExists = itemTasks(item).some((task) => task.id === taskId);
    if (!taskExists) throw new Error("The task was not found in your saved collection.");
    const updated = {
      ...item,
      tasks: itemTasks(item).map((task) => task.id === taskId ? taskUpdate : task),
      updatedAt: Date.now()
    };
    await storeRequest("readwrite", (store) => store.put(updated));
    await refreshItems();
    const refreshedItem = items.find((entry) => entry.id === itemId);
    return refreshedItem && itemTasks(refreshedItem).find((task) => task.id === taskId);
  }

  function taskCalendarEventIds(task) {
    return [...new Set([
      task.calendarEventId,
      ...(Array.isArray(task.calendarHistoricalEventIds) ? task.calendarHistoricalEventIds : []),
      ...(Array.isArray(task.calendarRolloverQueue)
        ? task.calendarRolloverQueue.map((entry) => entry && entry.eventId)
        : [])
    ].filter((id) => typeof id === "string" && id))];
  }

  function recurrenceUntil(throughDate) {
    const endOfDate = new Date(`${throughDate}T23:59:59`);
    return endOfDate.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  }

  function withRecurrenceEnd(rule, throughDate) {
    const ruleParts = rule.slice("RRULE:".length).split(";").filter((part) => !part.startsWith("UNTIL="));
    return `RRULE:${ruleParts.join(";")};UNTIL=${recurrenceUntil(throughDate)}`;
  }

  async function finishCalendarRollover(rollover) {
    let event;
    try {
      event = await calendarRequest("GET", rollover.eventId);
    } catch (error) {
      if (error.status === 404 || error.status === 410) return false;
      throw error;
    }
    if (!event || event.status === "cancelled") return false;
    if (!event || !event.start || !event.start.dateTime) {
      throw new Error("A linked Calendar event is missing its start date and could not be updated.");
    }
    const eventStartDate = event.start.dateTime.slice(0, 10);
    if (rollover.throughDate < eventStartDate) {
      if (!window.confirm(`Delete the Google Calendar event “${event.summary || rollover.eventId}”? It starts after the completion date and cannot be kept as a valid prior reminder.`)) {
        throw new Error("Calendar sync paused. No Calendar events were deleted; choose Sync now to review again.");
      }
      try {
        await calendarRequest("DELETE", rollover.eventId);
      } catch (error) {
        if (error.status !== 404 && error.status !== 410) throw error;
      }
      return true;
    }
    const recurrence = Array.isArray(event.recurrence) ? event.recurrence : [];
    const rules = recurrence.filter((entry) => entry.startsWith("RRULE:"));
    if (rules.length === 0) throw new Error("A linked Calendar event is no longer recurring.");
    await calendarRequest("PATCH", rollover.eventId, {
      recurrence: recurrence.map((entry) => entry.startsWith("RRULE:")
        ? withRecurrenceEnd(entry, rollover.throughDate)
        : entry)
    });
    return true;
  }

  async function upsertCalendarEvent(eventId, body, allowFreshId = true) {
    const patchBody = { ...body };
    delete patchBody.id;
    try {
      return await calendarRequest("PATCH", eventId, patchBody);
    } catch (error) {
      if (error.status !== 404 && error.status !== 410) throw error;
    }
    try {
      return await calendarRequest("POST", null, body);
    } catch (error) {
      if (error.status !== 409) throw error;
      try {
        return await calendarRequest("PATCH", eventId, patchBody);
      } catch (patchError) {
        if (patchError.status !== 404 && patchError.status !== 410) throw patchError;
      }
      const privateProperties = body.extendedProperties && body.extendedProperties.private;
      if (privateProperties && privateProperties.myThingsTaskId) {
        const matchingEvents = await listCalendarEvents({
          privateExtendedProperty: `myThingsTaskId=${privateProperties.myThingsTaskId}`
        });
        const existingEvent = matchingEvents.find((event) => {
          if (!event || !event.id || event.status === "cancelled") return false;
          const properties = event.extendedProperties && event.extendedProperties.private;
          return properties && properties.myThingsTaskId === privateProperties.myThingsTaskId
            && (properties.myThingsGeneration === undefined
              || properties.myThingsGeneration === privateProperties.myThingsGeneration);
        });
        if (existingEvent) return calendarRequest("PATCH", existingEvent.id, patchBody);
      }
      if (!allowFreshId) {
        throw calendarApiError(404, "The Calendar event was deleted while syncing. Retry sync to create one replacement.");
      }
      const replacementId = newCalendarEventId();
      const replacementBody = { ...body, id: replacementId };
      return upsertCalendarEvent(replacementId, replacementBody, false);
    }
  }

  function isLegacyTaskCalendarEvent(event, item, task) {
    const snapshotSummary = task.calendarEventSnapshot && task.calendarEventSnapshot.summary;
    const snapshotDescription = task.calendarEventSnapshot && task.calendarEventSnapshot.description;
    const expectedSummary = `${task.name} — ${item.name}`;
    const summaryMatches = event.summary === expectedSummary
      || (snapshotSummary && event.summary === snapshotSummary);
    const descriptionMatches = typeof event.description === "string"
      && (event.description.startsWith(`Maintenance task for ${item.name}.`)
        || (snapshotDescription && event.description === snapshotDescription));
    return summaryMatches
      && descriptionMatches;
  }

  async function findExistingTaskCalendarEvents(item, task) {
    const historicalIds = new Set([
      ...(Array.isArray(task.calendarHistoricalEventIds) ? task.calendarHistoricalEventIds : []),
      ...(Array.isArray(task.calendarRolloverQueue)
        ? task.calendarRolloverQueue.map((entry) => entry && entry.eventId)
        : [])
    ]);
    const candidates = new Map();
    const generation = String(task.calendarGeneration || 0);
    const addCandidate = (event) => {
      if (!event || !event.id || event.status === "cancelled") return;
      if (historicalIds.has(event.id) && event.id !== task.calendarEventId) return;
      const eventGeneration = event.extendedProperties
        && event.extendedProperties.private
        && event.extendedProperties.private.myThingsGeneration;
      if (eventGeneration !== undefined && eventGeneration !== generation) return;
      candidates.set(event.id, event);
    };

    const taggedEvents = await listCalendarEvents({
      privateExtendedProperty: `myThingsTaskId=${task.id}`
    });
    taggedEvents.forEach((event) => {
      const privateProperties = event.extendedProperties && event.extendedProperties.private;
      if (privateProperties && privateProperties.myThingsTaskId === task.id) addCandidate(event);
    });

    let linkedEventMissing = false;
    if (task.calendarEventId && !candidates.has(task.calendarEventId)) {
      try {
        const linkedEvent = await calendarRequest("GET", task.calendarEventId);
        if (linkedEvent && linkedEvent.status === "cancelled") linkedEventMissing = true;
        else addCandidate(linkedEvent);
      } catch (error) {
        if (error.status === 404 || error.status === 410) linkedEventMissing = true;
        else throw error;
      }
    }

    const legacyEvents = await listCalendarEvents({ q: task.name });
    legacyEvents.filter((event) => isLegacyTaskCalendarEvent(event, item, task)).forEach(addCandidate);
    const matches = [...candidates.values()].sort((left, right) => {
      if (left.id === task.calendarEventId) return -1;
      if (right.id === task.calendarEventId) return 1;
      const leftTagged = Boolean(left.extendedProperties && left.extendedProperties.private
        && left.extendedProperties.private.myThingsTaskId === task.id);
      const rightTagged = Boolean(right.extendedProperties && right.extendedProperties.private
        && right.extendedProperties.private.myThingsTaskId === task.id);
      if (leftTagged !== rightTagged) return leftTagged ? -1 : 1;
      return String(right.updated || "").localeCompare(String(left.updated || ""))
        || left.id.localeCompare(right.id);
    });
    return { matches, linkedEventMissing };
  }

  async function syncTaskCalendar(itemId, taskId) {
    let item = items.find((entry) => entry.id === itemId);
    let task = item && itemTasks(item).find((entry) => entry.id === taskId);
    if (!item || !task) throw new Error("The task could not be found. Its local data has not been changed.");

    while (Array.isArray(task.calendarRolloverQueue) && task.calendarRolloverQueue.length > 0) {
      const rollover = task.calendarRolloverQueue[0];
      if (!rollover || !rollover.eventId || !isValidDate(rollover.throughDate)) {
        throw new Error(`The saved Calendar update for “${task.name}” is invalid. Your local task is safe.`);
      }
      await finishCalendarRollover(rollover);
      const remainingQueue = task.calendarRolloverQueue.slice(1);
      const historicalIds = [...new Set([
        ...(Array.isArray(task.calendarHistoricalEventIds) ? task.calendarHistoricalEventIds : []),
        rollover.eventId
      ])];
      task = await persistTaskCalendarState(itemId, taskId, {
        ...task,
        calendarRolloverQueue: remainingQueue,
        calendarHistoricalEventIds: historicalIds
      });
      item = items.find((entry) => entry.id === itemId);
      if (!task || !item) throw new Error("The task could not be reloaded after its Calendar update.");
    }

    const existingEvents = await findExistingTaskCalendarEvents(item, task);
    const eventId = existingEvents.matches.length > 0
      ? existingEvents.matches[0].id
      : existingEvents.linkedEventMissing ? newCalendarEventId()
        : task.calendarEventId || calendarEventIdForTask(task);
    const eventBody = buildCalendarEvent(item, task, eventId);
    if (task.calendarEventId !== eventId || !task.calendarEventSnapshot) {
      task = await persistTaskCalendarState(itemId, taskId, {
        ...task,
        calendarEventId: eventId,
        calendarEventSnapshot: eventBody
      });
      item = items.find((entry) => entry.id === itemId);
      if (!task || !item) throw new Error("The task could not be reloaded before Calendar sync.");
    }
    const savedEvent = await upsertCalendarEvent(eventId, eventBody);
    const savedEventId = savedEvent && savedEvent.id || eventId;
    await persistTaskCalendarState(itemId, taskId, {
      ...task,
      calendarEventId: savedEventId,
      calendarEventSnapshot: { ...eventBody, id: savedEventId }
    });
    return Math.max(0, existingEvents.matches.length - 1);
  }

  function handleCalendarSyncError(error) {
    if (error.status === 401) {
      expireGoogleSession("Google sign-in expired. Reconnect, then choose Sync now. Your local changes are safe.");
      return;
    }
    setCalendarStatus(`Calendar sync failed: ${error.message} Your local changes are saved; choose Sync now to retry.`, "error");
  }

  async function syncAllTasks() {
    if (calendarSyncInProgress) return;
    if (!isGoogleCalendarConnected()) {
      setCalendarStatus("Connect Google Calendar before syncing tasks.", "error");
      return;
    }
    calendarSyncInProgress = true;
    updateCalendarButtons();
    const tasks = items.flatMap((item) => itemTasks(item).map((task) => ({
      itemId: item.id, taskId: task.id, name: task.name
    })));
    let synced = 0;
    let extraMatchingEvents = 0;
    const failures = [];
    try {
      for (const task of tasks) {
        try {
          extraMatchingEvents += await syncTaskCalendar(task.itemId, task.taskId);
          synced += 1;
        } catch (error) {
          failures.push(`${task.name}: ${error.message}`);
          if (error.status === 401) {
            handleCalendarSyncError(error);
            break;
          }
        }
      }
      if (failures.length > 0 && isGoogleCalendarConnected()) {
        const firstFailure = failures[0];
        const duplicateNote = extraMatchingEvents > 0
          ? ` Found ${extraMatchingEvents} additional matching Calendar event${extraMatchingEvents === 1 ? "" : "s"}; none were deleted.`
          : "";
        setCalendarStatus(`Synced ${synced} task${synced === 1 ? "" : "s"}. ${failures.length} need attention: ${firstFailure} Your local data is safe; choose Sync now to retry.${duplicateNote}`, "error");
      } else if (isGoogleCalendarConnected() && extraMatchingEvents > 0) {
        setCalendarStatus(`Synced ${synced} maintenance task${synced === 1 ? "" : "s"}. Found ${extraMatchingEvents} additional matching Calendar event${extraMatchingEvents === 1 ? "" : "s"}; none were deleted. Review Calendar and remove duplicates if you choose.`);
      } else if (isGoogleCalendarConnected()) {
        setCalendarStatus(`Synced ${synced} maintenance task${synced === 1 ? "" : "s"} with Google Calendar.`);
      }
    } finally {
      calendarSyncInProgress = false;
      updateCalendarButtons();
    }
  }

  function syncCalendarWhenAvailable() {
    if (!navigator.onLine || !isGoogleCalendarConnected() || calendarSyncInProgress) return;
    syncAllTasks().catch((error) => handleCalendarSyncError(error));
  }

  async function syncTaskIfConnected(itemId, taskId) {
    if (!isGoogleCalendarConnected()) return;
    try {
      const extraMatchingEvents = await syncTaskCalendar(itemId, taskId);
      setCalendarStatus(extraMatchingEvents > 0
        ? `Task changes synced. Found ${extraMatchingEvents} additional matching Calendar event${extraMatchingEvents === 1 ? "" : "s"}; none were deleted. Review Calendar and remove duplicates if you choose.`
        : "Task changes synced with Google Calendar.");
    } catch (error) {
      handleCalendarSyncError(error);
    }
  }

  async function syncItemTasksIfConnected(itemId) {
    const item = items.find((entry) => entry.id === itemId);
    if (!item || !isGoogleCalendarConnected()) return;
    for (const task of itemTasks(item)) {
      await syncTaskIfConnected(itemId, task.id);
    }
  }

  async function deleteCalendarEvents(task) {
    const eventIds = taskCalendarEventIds(task);
    if (eventIds.length > 0 && !isGoogleCalendarConnected()) {
      throw calendarApiError(401, "Reconnect Google Calendar before deleting this linked task so its recurring events can also be removed.");
    }
    for (const eventId of eventIds) {
      try {
        await calendarRequest("DELETE", eventId);
      } catch (error) {
        if (error.status !== 404 && error.status !== 410) throw error;
      }
    }
  }

  function resetPhotoPreview() {
    if (selectedPhotoUrl) URL.revokeObjectURL(selectedPhotoUrl);
    selectedPhotoUrl = null;
    elements.photo.value = "";
    elements.photoPreview.hidden = true;
    elements.photoPreviewImage.removeAttribute("src");
    elements.photoFileName.textContent = "";
    elements.photoHelp.hidden = false;
  }

  function showPhotoPreview(blob, fileName) {
    if (selectedPhotoUrl) URL.revokeObjectURL(selectedPhotoUrl);
    selectedPhotoUrl = URL.createObjectURL(blob);
    elements.photoPreviewImage.src = selectedPhotoUrl;
    elements.photoFileName.textContent = fileName || "Current photo";
    elements.photoPreview.hidden = false;
    elements.photoHelp.hidden = true;
  }

  function openFolderDialog(mode, folder, parentId) {
    folderDialogMode = mode;
    editingFolderId = folder ? folder.id : null;
    const isCreate = mode === "create";
    const isMove = mode === "move";
    elements.folderDialogTitle.textContent = isCreate ? "New folder" : isMove ? "Move folder" : "Rename folder";
    elements.saveFolderButton.textContent = isCreate ? "Create folder" : isMove ? "Move folder" : "Save name";
    elements.folderName.value = isCreate ? "" : folder.name;
    elements.folderName.disabled = isMove;
    elements.folderParentSelect.closest(".field").hidden = !isCreate && !isMove;
    const excludedIds = folder ? descendantFolderIds(folder.id) : new Set();
    const initialParent = isCreate ? parentId : folder && folder.parentId;
    populateFolderSelect(elements.folderParentSelect, initialParent, false, excludedIds);
    elements.folderDialog.showModal();
    if (isCreate || !isMove) elements.folderName.focus();
    else elements.folderParentSelect.focus();
  }

  function isValidFolderParent(folderId, parentId) {
    if (!parentId) return true;
    if (!getFolder(parentId)) return false;
    const visited = new Set();
    let parent = getFolder(parentId);
    while (parent && !visited.has(parent.id)) {
      if (parent.id === folderId) return false;
      visited.add(parent.id);
      parent = getFolder(parent.parentId);
    }
    return !parent;
  }

  async function saveFolder(event) {
    event.preventDefault();
    const name = elements.folderName.value.trim();
    if (!name) {
      elements.folderName.focus();
      return;
    }
    const existing = editingFolderId ? getFolder(editingFolderId) : null;
    if (folderDialogMode !== "create" && !existing) {
      notify("That folder no longer exists. Refresh and try again.");
      return;
    }
    const parentId = folderDialogMode === "rename"
      ? existing.parentId || null
      : elements.folderParentSelect.value || null;
    if (!isValidFolderParent(existing ? existing.id : null, parentId)) {
      notify("A folder cannot be moved inside itself or one of its subfolders.");
      return;
    }
    const folder = {
      ...(existing || {}),
      id: existing ? existing.id : makeId(),
      name: folderDialogMode === "move" ? existing.name : name,
      parentId,
      createdAt: existing ? existing.createdAt : Date.now(),
      updatedAt: Date.now()
    };
    elements.saveFolderButton.disabled = true;
    try {
      await storeRequest("readwrite", (store) => store.put(folder), FOLDER_STORE_NAME);
      elements.folderDialog.close();
      await refreshItems();
      clearNotice();
      notify(folderDialogMode === "create" ? `Created “${folder.name}”.` : folderDialogMode === "move"
        ? `Moved “${folder.name}” to ${parentId ? folderLabel(parentId) : "top level"}.`
        : `Renamed folder to “${folder.name}”.`);
    } catch (error) {
      notify(`Could not save this folder: ${error.message}`);
    } finally {
      elements.saveFolderButton.disabled = false;
    }
  }

  async function deleteFolder(folder) {
    const children = childFolders(folder.id);
    const containedItems = items.filter((item) => item.folderId === folder.id);
    const destination = folder.parentId ? folderLabel(folder.parentId) : "the top level";
    if (!window.confirm(`Delete “${folder.name}”? Its ${containedItems.length} item${containedItems.length === 1 ? "" : "s"} and ${children.length} subfolder${children.length === 1 ? "" : "s"} will move up one level to ${destination}. No items or tasks will be deleted.`)) return;
    try {
      await updateStores([STORE_NAME, FOLDER_STORE_NAME], (transaction) => {
        const itemStore = transaction.objectStore(STORE_NAME);
        const folderStore = transaction.objectStore(FOLDER_STORE_NAME);
        containedItems.forEach((item) => itemStore.put({ ...item, folderId: folder.parentId || null }));
        children.forEach((child) => folderStore.put({ ...child, parentId: folder.parentId || null }));
        folderStore.delete(folder.id);
      });
      await refreshItems();
      clearNotice();
      notify(`Deleted “${folder.name}”. Its ${containedItems.length} item${containedItems.length === 1 ? "" : "s"} and ${children.length} subfolder${children.length === 1 ? "" : "s"} were moved up one level.`);
    } catch (error) {
      notify(`Could not delete this folder. Its items and subfolders are still saved: ${error.message}`);
    }
  }

  async function moveSelectedItems() {
    const destinationId = elements.bulkFolderSelect.value || null;
    if (destinationId && !getFolder(destinationId)) {
      notify("That destination folder no longer exists. Refresh and try again.");
      return;
    }
    const movedItems = items.filter((item) => selectedItemIds.has(item.id) && item.folderId !== destinationId);
    if (movedItems.length === 0) {
      notify("The selected items are already in that folder.");
      return;
    }
    try {
      await storeRequest("readwrite", (store) => {
        let lastRequest;
        movedItems.forEach((item) => {
          lastRequest = store.put({ ...item, folderId: destinationId });
        });
        return lastRequest;
      });
      selectedItemIds.clear();
      await refreshItems();
      clearNotice();
      notify(`Moved ${movedItems.length} item${movedItems.length === 1 ? "" : "s"}. Their tasks and Calendar links were left unchanged.`);
    } catch (error) {
      notify(`Could not move the selected items: ${error.message}`);
    }
  }

  function openForm(item) {
    clearNotice();
    elements.form.reset();
    resetPhotoPreview();
    currentPhoto = item && item.photo instanceof Blob ? item.photo : null;
    removeCurrentPhoto = false;
    elements.itemId.value = item ? item.id : "";
    elements.dialogTitle.textContent = item ? "Edit item" : "Add an item";
    elements.saveButton.textContent = item ? "Save changes" : "Save item";
    elements.name.value = item ? item.name : "";
    elements.category.value = item ? item.category : "";
    elements.location.value = item ? item.location : "";
    elements.purchaseDate.value = item ? item.purchaseDate : "";
    elements.purchasePrice.value = item ? item.purchasePrice : "";
    elements.currentPrice.value = item ? item.currentPrice : "";
    elements.priceDate.value = item ? item.priceDate : "";
    elements.notes.value = item ? item.notes : "";
    populateFolderSelect(elements.itemFolder, item ? item.folderId : currentFolderId, true);
    if (currentPhoto) showPhotoPreview(currentPhoto, "Current photo (choose a new one to replace it)");
    elements.dialog.showModal();
    elements.name.focus();
  }

  async function saveItem(event) {
    event.preventDefault();
    clearNotice();
    elements.saveButton.disabled = true;
    const photoFile = elements.photo.files[0];
    const id = elements.itemId.value || makeId();
    const existing = items.find((item) => item.id === id);
    const photo = photoFile || (removeCurrentPhoto ? null : currentPhoto);
    const item = {
      ...(existing || {}),
      id,
      name: elements.name.value.trim(),
      category: elements.category.value.trim(),
      location: elements.location.value.trim(),
      purchaseDate: elements.purchaseDate.value,
      purchasePrice: elements.purchasePrice.value,
      currentPrice: elements.currentPrice.value,
      priceDate: elements.priceDate.value,
      notes: elements.notes.value.trim(),
      folderId: elements.itemFolder.value || null,
      photo,
      tasks: existing ? itemTasks(existing) : [],
      serviceHistory: existing ? itemHistory(existing) : [],
      createdAt: existing ? existing.createdAt : Date.now(),
      updatedAt: Date.now()
    };
    try {
      await storeRequest("readwrite", (store) => store.put(item));
      elements.dialog.close();
      await refreshItems();
      if (existing && existing.name !== item.name) await syncItemTasksIfConnected(item.id);
    } catch (error) {
      notify(`Could not save this item: ${error.message}`);
    } finally {
      elements.saveButton.disabled = false;
    }
  }

  async function deleteItem(item) {
    if (!window.confirm(`Delete “${item.name}”, its tasks and history, and any linked Google Calendar events? This cannot be undone.`)) return;
    try {
      for (const task of itemTasks(item)) await deleteCalendarEvents(task);
      await storeRequest("readwrite", (store) => store.delete(item.id));
      await refreshItems();
      clearNotice();
    } catch (error) {
      handleCalendarSyncError(error);
      notify(`Could not delete this item. It and its local history are still saved: ${error.message}`);
    }
  }

  function openDetails(itemId) {
    activeItemId = itemId;
    renderDetails(itemId);
    elements.detailsDialog.showModal();
  }

  function appendDetailRow(container, label, value) {
    if (!value) return;
    const row = document.createElement("p");
    const heading = document.createElement("strong");
    heading.textContent = `${label}: `;
    const content = document.createElement("span");
    content.textContent = value;
    row.append(heading, content);
    container.append(row);
  }

  function renderDetails(itemId) {
    const item = items.find((entry) => entry.id === itemId);
    if (!item) {
      elements.detailsDialog.close();
      return;
    }
    elements.detailsTitle.textContent = item.name;
    elements.detailsSubtitle.textContent = [item.category, item.location].filter(Boolean).join(" · ") || "Your item";
    elements.detailsAbout.replaceChildren();
    appendDetailRow(elements.detailsAbout, "Purchased", item.purchaseDate ? formatDate(item.purchaseDate) : "");
    appendDetailRow(elements.detailsAbout, "Price paid", item.purchasePrice !== "" ? formatPrice(item.purchasePrice) : "");
    appendDetailRow(elements.detailsAbout, "Current price", item.currentPrice !== "" ? formatPrice(item.currentPrice) : "");
    appendDetailRow(elements.detailsAbout, "Price checked", item.priceDate ? formatDate(item.priceDate) : "");
    appendDetailRow(elements.detailsAbout, "Notes", item.notes);
    elements.detailsTasks.replaceChildren();
    const tasks = itemTasks(item);
    if (tasks.length === 0) {
      const empty = document.createElement("p");
      empty.className = "schedule-empty";
      empty.textContent = "No maintenance tasks yet. Add one to start a schedule.";
      elements.detailsTasks.append(empty);
    }
    tasks.forEach((task) => {
      const row = document.createElement("article");
      row.className = "details-task";
      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = task.name;
      const detail = document.createElement("span");
      const dueDate = taskDueDate(task);
      const isOverdue = dueDate < todayString();
      detail.textContent = `Maintenance period: ${intervalLabel(task)} · Last done / start from ${formatDate(effectiveLastDoneDate(task))} · ${isOverdue ? "Overdue" : "Next due"} ${formatDate(dueDate)}`;
      info.append(title, detail);
      if (task.reminderTimes && task.reminderTimes.length) {
        const reminders = document.createElement("span");
        reminders.className = "task-reminders";
        reminders.textContent = `Reminder${task.reminderTimes.length > 1 ? "s" : ""}: ${task.reminderTimes.join(", ")}`;
        info.append(reminders);
      }
      const actions = document.createElement("div");
      actions.className = "details-task-actions";
      const done = document.createElement("button");
      done.type = "button";
      done.className = "text-button";
      done.textContent = "Mark done";
      done.addEventListener("click", () => openCompletionForm(item.id, task.id));
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "text-button";
      edit.textContent = "Edit";
      edit.addEventListener("click", () => openTaskForm(item.id, task));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "text-button danger-button";
      remove.textContent = "Delete";
      remove.addEventListener("click", () => deleteTask(item.id, task.id));
      actions.append(done, edit, remove);
      row.append(info, actions);
      elements.detailsTasks.append(row);
    });
    elements.detailsHistory.replaceChildren();
    const history = [...itemHistory(item)].sort((left, right) => right.date.localeCompare(left.date));
    if (history.length === 0) {
      const empty = document.createElement("p");
      empty.className = "schedule-empty";
      empty.textContent = "Completed tasks and service visits will show up here.";
      elements.detailsHistory.append(empty);
    }
    history.forEach((entry) => {
      const row = document.createElement("p");
      row.className = "history-entry";
      const name = document.createElement("strong");
      name.textContent = entry.description;
      const date = document.createElement("span");
      date.textContent = formatDate(entry.date);
      row.append(name, date);
      elements.detailsHistory.append(row);
    });
    elements.editDetailsButton.onclick = () => {
      elements.detailsDialog.close();
      openForm(items.find((entry) => entry.id === itemId));
    };
    elements.addTaskButton.onclick = () => openTaskForm(itemId, null);
  }

  function openTaskForm(itemId, task) {
    clearNotice();
    elements.detailsDialog.close();
    elements.taskForm.reset();
    elements.taskId.value = task ? task.id : "";
    elements.taskDialogTitle.textContent = task ? "Edit maintenance period" : "Add maintenance period";
    elements.saveTaskButton.textContent = task ? "Save changes" : "Save period";
    elements.taskName.value = task ? task.name : "";
    elements.taskStartDate.value = task ? effectiveLastDoneDate(task) : todayString();
    const firstDueIsConsumed = Boolean(task && task.lastCompletedAt);
    elements.taskFirstDueDate.value = task && !firstDueIsConsumed ? task.firstDueDate || "" : "";
    elements.taskFirstDueDate.disabled = firstDueIsConsumed;
    elements.taskInterval.value = task ? task.interval : "6";
    elements.taskUnit.value = task ? task.unit : "months";
    elements.reminderTimes.replaceChildren();
    (task ? task.reminderTimes || [] : ["09:00"]).forEach((time) => addReminderRow(time, true));
    updateReminderButton();
    elements.taskForm.dataset.itemId = itemId;
    elements.taskDialog.showModal();
    elements.taskName.focus();
  }

  function updateReminderButton() {
    elements.addReminderButton.disabled = elements.reminderTimes.children.length >= MAX_CALENDAR_REMINDERS;
  }

  function addReminderRow(value, preserveExisting) {
    if (elements.reminderTimes.children.length >= MAX_CALENDAR_REMINDERS && !preserveExisting) return;
    const row = document.createElement("div");
    row.className = "reminder-row";
    const input = document.createElement("input");
    input.type = "time";
    input.value = value || "09:00";
    input.setAttribute("aria-label", "Reminder time");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "text-button danger-button";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
      row.remove();
      if (elements.reminderTimes.children.length === 0) addReminderRow("");
      updateReminderButton();
    });
    row.append(input, remove);
    elements.reminderTimes.append(row);
    updateReminderButton();
  }

  async function saveTask(event) {
    event.preventDefault();
    const item = items.find((entry) => entry.id === elements.taskForm.dataset.itemId);
    if (!item) {
      notify("This item could not be found. Reopen it and try again.");
      return;
    }
    elements.saveTaskButton.disabled = true;
    const taskId = elements.taskId.value || makeId();
    const existing = itemTasks(item).find((task) => task.id === taskId);
    const startDate = elements.taskStartDate.value;
    const firstDueDate = elements.taskFirstDueDate.disabled
      ? null
      : elements.taskFirstDueDate.value || null;
    const firstDueOverrideUnchanged = existing
      && firstDueDate === (existing.firstDueDate || null);
    const anchorSourceDate = firstDueDate && (!existing || !existing.lastCompletedAt)
      ? firstDueDate
      : startDate;
    const anchorDay = existing && startDate === effectiveLastDoneDate(existing) && firstDueOverrideUnchanged
      ? scheduleAnchorDay(existing)
      : dateFromString(anchorSourceDate).getUTCDate();
    const task = {
      ...(existing || {}),
      id: taskId,
      name: elements.taskName.value.trim(),
      startDate,
      firstDueDate,
      anchorDay,
      interval: Number(elements.taskInterval.value),
      unit: elements.taskUnit.value,
      reminderTimes: [...elements.reminderTimes.querySelectorAll('input[type="time"]')]
        .map((input) => input.value).filter(Boolean),
      calendarEventId: existing ? existing.calendarEventId || null : null
    };
    const updated = {
      ...item,
      tasks: existing
        ? itemTasks(item).map((entry) => entry.id === taskId ? task : entry)
        : [...itemTasks(item), task],
      updatedAt: Date.now()
    };
    try {
      await storeRequest("readwrite", (store) => store.put(updated));
      elements.taskDialog.close();
      await refreshItems();
      activeItemId = item.id;
      openDetails(item.id);
      await syncTaskIfConnected(item.id, taskId);
    } catch (error) {
      notify(`Could not save this task: ${error.message}`);
    } finally {
      elements.saveTaskButton.disabled = false;
    }
  }

  async function deleteTask(itemId, taskId) {
    const item = items.find((entry) => entry.id === itemId);
    const task = item && itemTasks(item).find((entry) => entry.id === taskId);
    if (!item || !task || !window.confirm(`Delete the “${task.name}” task and any linked Google Calendar events? Its service history will stay.`)) return;
    try {
      await deleteCalendarEvents(task);
      await storeRequest("readwrite", (store) => store.put({
        ...item, tasks: itemTasks(item).filter((entry) => entry.id !== taskId), updatedAt: Date.now()
      }));
      await refreshItems();
    } catch (error) {
      handleCalendarSyncError(error);
      notify(`Could not delete this task. It is still saved: ${error.message}`);
    }
  }

  function openCompletionForm(itemId, taskId) {
    const item = items.find((entry) => entry.id === itemId);
    const task = item && itemTasks(item).find((entry) => entry.id === taskId);
    if (!item || !task) return;
    activeItemId = itemId;
    completionReturnToDetails = elements.detailsDialog.open;
    if (completionReturnToDetails) elements.detailsDialog.close();
    elements.completionForm.dataset.itemId = itemId;
    elements.completionForm.dataset.taskId = taskId;
    elements.completionTaskName.textContent = task.name;
    elements.completionDate.max = todayString();
    elements.completionDate.value = todayString();
    elements.completionError.hidden = true;
    elements.completionDialog.showModal();
    elements.completionDate.focus();
  }

  async function saveCompletion(event) {
    event.preventDefault();
    const completedOn = elements.completionDate.value;
    if (!isValidDate(completedOn) || completedOn > todayString()) {
      elements.completionError.textContent = "Choose a valid date that is today or earlier.";
      elements.completionError.hidden = false;
      return;
    }
    const itemId = elements.completionForm.dataset.itemId;
    const taskId = elements.completionForm.dataset.taskId;
    const returnToDetails = completionReturnToDetails;
    completionReturnToDetails = false;
    elements.saveCompletionButton.disabled = true;
    try {
      await completeTask(itemId, taskId, completedOn, returnToDetails);
    } finally {
      elements.saveCompletionButton.disabled = false;
    }
  }

  async function completeTask(itemId, taskId, completedOn, returnToDetails) {
    const item = items.find((entry) => entry.id === itemId);
    const task = item && itemTasks(item).find((entry) => entry.id === taskId);
    if (!item || !task) {
      elements.completionError.textContent = "This task could not be found. Close this form and try again.";
      elements.completionError.hidden = false;
      return;
    }
    const completionDate = dateFromString(completedOn);
    const completionDay = completionDate.getUTCDate();
    const lastDay = new Date(Date.UTC(
      completionDate.getUTCFullYear(), completionDate.getUTCMonth() + 1, 0
    )).getUTCDate();
    const currentAnchorDay = scheduleAnchorDay(task);
    const anchorDay = completionDay === lastDay && currentAnchorDay > completionDay
      ? currentAnchorDay
      : completionDay;
    const updatedTask = {
      ...task,
      startDate: completedOn,
      lastCompletedAt: completedOn,
      firstDueDate: null,
      calendarGeneration: (Number.isInteger(task.calendarGeneration) ? task.calendarGeneration : 0) + 1,
      anchorDay
    };
    let calendarSnapshotError = "";
    if (task.calendarEventId) {
      const rolloverQueue = Array.isArray(task.calendarRolloverQueue)
        ? [...task.calendarRolloverQueue]
        : [];
      rolloverQueue.push({
        eventId: task.calendarEventId,
        throughDate: completedOn,
        eventBody: task.calendarEventSnapshot || null
      });
      const nextEventId = newCalendarEventId();
      Object.assign(updatedTask, {
        calendarEventId: nextEventId,
        calendarEventSnapshot: null,
        calendarRolloverQueue: rolloverQueue
      });
      try {
        updatedTask.calendarEventSnapshot = buildCalendarEvent(item, updatedTask, nextEventId);
      } catch (error) {
        calendarSnapshotError = error.message;
      }
    }
    const updated = {
      ...item,
      tasks: itemTasks(item).map((entry) => entry.id === taskId ? updatedTask : entry),
      serviceHistory: [{
        id: makeId(), date: completedOn, description: `${task.name} completed`
      }, ...itemHistory(item)],
      updatedAt: Date.now()
    };
    try {
      await storeRequest("readwrite", (store) => store.put(updated));
      elements.completionDialog.close();
      await refreshItems();
      if (returnToDetails) openDetails(itemId);
      notify(`Recorded “${task.name}” in ${item.name}’s service history.`);
      await syncTaskIfConnected(itemId, taskId);
      if (calendarSnapshotError && !isGoogleCalendarConnected()) {
        setCalendarStatus(`Completion saved locally. Calendar needs attention: ${calendarSnapshotError} Connect Google Calendar to retry.`, "error");
      }
    } catch (error) {
      const message = `Could not record this completion: ${error.message}`;
      elements.completionError.textContent = message;
      elements.completionError.hidden = false;
      notify(message);
      completionReturnToDetails = returnToDetails;
    }
  }

  async function addServiceRecord(itemId) {
    const item = items.find((entry) => entry.id === itemId);
    if (!item) return;
    const description = window.prompt("What service or maintenance was done?");
    if (description === null || !description.trim()) return;
    try {
      await storeRequest("readwrite", (store) => store.put({
        ...item,
        serviceHistory: [{
          id: makeId(), date: todayString(), description: description.trim()
        }, ...itemHistory(item)],
        updatedAt: Date.now()
      }));
      await refreshItems();
      openDetails(itemId);
    } catch (error) {
      notify(`Could not add this service record: ${error.message}`);
    }
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error || new Error("Could not read an item photo for backup."));
      reader.readAsDataURL(blob);
    });
  }

  function dataUrlToBlob(value) {
    const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(value);
    if (!match) throw new Error("A backup contains an invalid photo.");
    const mime = match[1] || "application/octet-stream";
    const content = match[2] ? atob(match[3]) : decodeURIComponent(match[3]);
    const bytes = Uint8Array.from(content, (character) => character.charCodeAt(0));
    return new Blob([bytes], { type: mime });
  }

  function isValidDate(value) {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      && dateKey(dateFromString(value)) === value;
  }

  function validateBackupItem(entry) {
    if (!entry || typeof entry.id !== "string" || typeof entry.name !== "string" || !entry.name.trim()) {
      throw new Error("The backup contains an item without a valid name or ID.");
    }
    if (entry.folderId !== undefined && entry.folderId !== null && typeof entry.folderId !== "string") {
      throw new Error(`The folder for “${entry.name}” is invalid.`);
    }
    if (entry.tasks !== undefined && !Array.isArray(entry.tasks)) {
      throw new Error(`The tasks for “${entry.name}” are invalid.`);
    }
    const tasks = entry.tasks || [];
    tasks.forEach((task) => {
      if (!task || typeof task.id !== "string" || typeof task.name !== "string" || !task.name.trim()
        || !isValidDate(task.startDate) || !Number.isInteger(task.interval) || task.interval < 1 || task.interval > 999
        || !["days", "weeks", "months", "years"].includes(task.unit)
        || (task.anchorDay !== undefined && (!Number.isInteger(task.anchorDay) || task.anchorDay < 1 || task.anchorDay > 31))
        || (task.lastCompletedAt !== undefined && !isValidDate(task.lastCompletedAt))
        || (task.firstDueDate !== undefined && task.firstDueDate !== null && task.firstDueDate !== ""
          && !isValidDate(task.firstDueDate))
        || (task.calendarGeneration !== undefined
          && (!Number.isInteger(task.calendarGeneration) || task.calendarGeneration < 0))
        || (task.reminderTimes !== undefined && (!Array.isArray(task.reminderTimes)
          || task.reminderTimes.some((time) => typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))))) {
        throw new Error(`The backup contains an invalid maintenance task for “${entry.name}”.`);
      }
    });
    if (entry.serviceHistory !== undefined && !Array.isArray(entry.serviceHistory)) {
      throw new Error(`The service history for “${entry.name}” is invalid.`);
    }
    (entry.serviceHistory || []).forEach((record) => {
      if (!record || typeof record.id !== "string" || typeof record.description !== "string"
        || !record.description.trim() || !isValidDate(record.date)) {
        throw new Error(`The backup contains an invalid service record for “${entry.name}”.`);
      }
    });
    if (entry.photo && (typeof entry.photo !== "object" || typeof entry.photo.dataUrl !== "string")) {
      throw new Error(`The photo for “${entry.name}” is invalid.`);
    }
    if (tasks.some((task) => task.calendarEventId !== undefined
      && task.calendarEventId !== null && typeof task.calendarEventId !== "string")) {
      throw new Error(`The calendar event IDs for “${entry.name}” are invalid.`);
    }
    if (tasks.some((task) => task.calendarHistoricalEventIds !== undefined
      && (!Array.isArray(task.calendarHistoricalEventIds)
        || task.calendarHistoricalEventIds.some((id) => typeof id !== "string" || !id)))) {
      throw new Error(`The saved Calendar history for “${entry.name}” is invalid.`);
    }
    if (tasks.some((task) => task.calendarRolloverQueue !== undefined
      && (!Array.isArray(task.calendarRolloverQueue) || task.calendarRolloverQueue.some((rollover) =>
        !rollover || typeof rollover.eventId !== "string" || !rollover.eventId
        || !isValidDate(rollover.throughDate)
        || (rollover.eventBody !== null && rollover.eventBody !== undefined
          && (typeof rollover.eventBody !== "object" || Array.isArray(rollover.eventBody)
            || rollover.eventBody.id !== rollover.eventId)))))) {
      throw new Error(`The pending Calendar updates for “${entry.name}” are invalid.`);
    }
    if (tasks.some((task) => task.calendarEventSnapshot !== undefined
      && task.calendarEventSnapshot !== null
      && (typeof task.calendarEventSnapshot !== "object" || Array.isArray(task.calendarEventSnapshot)
        || task.calendarEventSnapshot.id !== task.calendarEventId))) {
      throw new Error(`The saved Calendar event details for “${entry.name}” are invalid.`);
    }
  }

  function validateBackupFolders(entries) {
    if (!Array.isArray(entries)) throw new Error("The backup folder list is invalid.");
    const ids = new Set();
    return entries.map((folder) => {
      if (!folder || typeof folder.id !== "string" || !folder.id
        || typeof folder.name !== "string" || !folder.name.trim()
        || (folder.parentId !== undefined && folder.parentId !== null && typeof folder.parentId !== "string")) {
        throw new Error("The backup contains an invalid folder.");
      }
      if (ids.has(folder.id)) throw new Error("The backup contains duplicate folder IDs.");
      ids.add(folder.id);
      return {
        ...folder,
        name: folder.name.trim(),
        parentId: folder.parentId || null
      };
    });
  }

  function validateFolderTree(folderRecords) {
    const byId = new Map();
    folderRecords.forEach((folder) => {
      if (byId.has(folder.id)) throw new Error("The backup contains duplicate folder IDs.");
      byId.set(folder.id, folder);
    });
    folderRecords.forEach((folder) => {
      if (folder.parentId && !byId.has(folder.parentId)) {
        throw new Error(`The parent folder for “${folder.name}” is missing.`);
      }
      const visited = new Set();
      let current = folder;
      while (current) {
        if (visited.has(current.id)) throw new Error("The backup contains a folder cycle.");
        visited.add(current.id);
        current = current.parentId ? byId.get(current.parentId) : null;
      }
    });
  }

  async function exportBackup() {
    try {
      const backupItems = await Promise.all(items.map(async (item) => ({
        ...item,
        photo: item.photo instanceof Blob ? {
          dataUrl: await blobToDataUrl(item.photo), name: item.photo.name || ""
        } : null
      })));
      const backup = {
        format: "my-things-backup",
        version: 2,
        exportedAt: new Date().toISOString(),
        folders,
        items: backupItems
      };
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `my-things-backup-${todayString()}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify("Your backup was exported.");
    } catch (error) {
      notify(`Could not export your backup: ${error.message}`);
    }
  }

  async function importBackup(file) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.format !== "my-things-backup" || ![1, 2].includes(parsed.version) || !Array.isArray(parsed.items)) {
        throw new Error("This file is not a My Things backup.");
      }
      const importedFolders = parsed.version === 2 ? validateBackupFolders(parsed.folders) : [];
      const mergedFolders = new Map(folders.map((folder) => [folder.id, folder]));
      importedFolders.forEach((folder) => mergedFolders.set(folder.id, folder));
      validateFolderTree([...mergedFolders.values()]);
      const imported = await Promise.all(parsed.items.map(async (entry) => {
        validateBackupItem(entry);
        const folderId = parsed.version === 2 ? entry.folderId || null : null;
        if (folderId && !mergedFolders.has(folderId)) {
          throw new Error(`The folder for “${entry.name}” is missing from the backup.`);
        }
        const photo = entry.photo && typeof entry.photo.dataUrl === "string"
          ? dataUrlToBlob(entry.photo.dataUrl)
          : entry.photo instanceof Blob ? entry.photo : null;
        return {
          ...entry,
          photo,
          folderId,
          category: typeof entry.category === "string" ? entry.category : "",
          location: typeof entry.location === "string" ? entry.location : "",
          tasks: Array.isArray(entry.tasks)
            ? entry.tasks.map((task) => ({ ...task, reminderTimes: task.reminderTimes || [] }))
            : [],
          serviceHistory: Array.isArray(entry.serviceHistory) ? entry.serviceHistory : [],
          updatedAt: Date.now()
        };
      }));
      await updateStores([STORE_NAME, FOLDER_STORE_NAME], (transaction) => {
        const itemStore = transaction.objectStore(STORE_NAME);
        const folderStore = transaction.objectStore(FOLDER_STORE_NAME);
        importedFolders.forEach((folder) => folderStore.put(folder));
        imported.forEach((item) => itemStore.put(item));
      });
      await refreshItems();
      if (isGoogleCalendarConnected()) await syncAllTasks();
      notify(`Imported ${imported.length} item${imported.length === 1 ? "" : "s"}. Matching IDs were updated; other items were kept.`);
    } catch (error) {
      notify(`Could not import this backup: ${error.message}`);
    } finally {
      elements.importFile.value = "";
    }
  }

  elements.addButton.addEventListener("click", () => openForm(null));
  elements.emptyAddButton.addEventListener("click", () => openForm(null));
  elements.closeButton.addEventListener("click", () => elements.dialog.close());
  elements.cancelButton.addEventListener("click", () => elements.dialog.close());
  elements.form.addEventListener("submit", saveItem);
  elements.search.addEventListener("input", render);
  elements.categoryFilter.addEventListener("change", render);
  elements.allThingsButton.addEventListener("click", () => setFolderView(null));
  elements.unfiledButton.addEventListener("click", () => setFolderView(UNFILED_VIEW));
  elements.createFolderButton.addEventListener("click", () => openFolderDialog("create", null, null));
  elements.createSubfolderButton.addEventListener("click", () => {
    if (currentFolderId && currentFolderId !== UNFILED_VIEW) {
      openFolderDialog("create", null, currentFolderId);
    }
  });
  elements.folderForm.addEventListener("submit", saveFolder);
  elements.closeFolderDialogButton.addEventListener("click", () => elements.folderDialog.close());
  elements.cancelFolderDialogButton.addEventListener("click", () => elements.folderDialog.close());
  elements.moveItemsButton.addEventListener("click", moveSelectedItems);
  elements.clearSelectionButton.addEventListener("click", () => {
    selectedItemIds.clear();
    render();
  });
  elements.photo.addEventListener("change", () => {
    const file = elements.photo.files[0];
    if (file) showPhotoPreview(file, file.name);
    else if (currentPhoto && !removeCurrentPhoto) showPhotoPreview(currentPhoto, "Current photo");
    else resetPhotoPreview();
  });
  elements.removePhotoButton.addEventListener("click", () => {
    removeCurrentPhoto = true;
    currentPhoto = null;
    resetPhotoPreview();
  });
  elements.dialog.addEventListener("close", () => {
    resetPhotoPreview();
    currentPhoto = null;
  });
  elements.closeDetailsButton.addEventListener("click", () => elements.detailsDialog.close());
  elements.addTaskButton.addEventListener("click", () => {
    if (activeItemId) openTaskForm(activeItemId, null);
  });
  elements.closeTaskButton.addEventListener("click", () => elements.taskDialog.close());
  elements.cancelTaskButton.addEventListener("click", () => elements.taskDialog.close());
  elements.taskForm.addEventListener("submit", saveTask);
  elements.addReminderButton.addEventListener("click", () => addReminderRow("09:00"));
  elements.closeCompletionButton.addEventListener("click", () => elements.completionDialog.close());
  elements.cancelCompletionButton.addEventListener("click", () => elements.completionDialog.close());
  elements.completionForm.addEventListener("submit", saveCompletion);
  elements.completionDialog.addEventListener("close", () => {
    if (completionReturnToDetails) {
      completionReturnToDetails = false;
      openDetails(activeItemId);
    }
  });
  elements.exportButton.addEventListener("click", exportBackup);
  elements.importButton.addEventListener("click", () => elements.importFile.click());
  elements.importFile.addEventListener("change", () => importBackup(elements.importFile.files[0]));
  elements.themeSelect.addEventListener("change", () => applyTheme(elements.themeSelect.value, true));
  elements.calendarConnectButton.addEventListener("click", connectGoogleCalendar);
  elements.calendarSyncButton.addEventListener("click", syncAllTasks);
  elements.calendarDisconnectButton.addEventListener("click", disconnectGoogleCalendar);
  window.addEventListener("online", syncCalendarWhenAvailable);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") syncCalendarWhenAvailable();
  });

  const addServiceButton = document.createElement("button");
  addServiceButton.type = "button";
  addServiceButton.className = "button button-quiet";
  addServiceButton.textContent = "Add service record";
  addServiceButton.addEventListener("click", () => {
    if (activeItemId) addServiceRecord(activeItemId);
  });
  elements.detailsHistory.before(addServiceButton);

  initializeTheme();
  updateCalendarButtons();
  if (navigator.onLine) {
    loadGoogleIdentityServices().catch((error) => setCalendarStatus(error.message, "error"));
  }
  requestPersistentStorage();
  registerServiceWorker();
  refreshItems().catch((error) => {
    notify(`Could not load your items: ${error.message}`);
    elements.emptyTitle.textContent = "Your collection could not be opened.";
    elements.emptyCopy.textContent = "Try closing other My Things tabs, then refresh this page.";
    elements.emptyState.classList.add("visible");
  });
})();
