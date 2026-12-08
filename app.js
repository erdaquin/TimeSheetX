            document.addEventListener("DOMContentLoaded", () => {
                // Tiny ID lookup helper plus a centralized registry of DOM elements used below.
                // Keeping references here avoids repeatedly searching the document.
                const $ = (id) => document.getElementById(id),
                    D = {
                        grid: $("grid"),
                        start: $("start"),
                        end: $("end"),
                        defaultDayStart: $("default-day-start"),
                        defaultDayEnd: $("default-day-end"),
                        status: $("status"),
                        reset: $("reset"),
                        imp: $("import"),
                        file: $("file"),
                        exp: $("export"),
                        newHistory: $("new-history"),
                        saveHistory: $("save-history"),
                        editMenu: $("edit-menu"), editMenuButton: $("edit-menu-button"), editMenuPopover: $("edit-menu-popover"), undo: $("undo"), redo: $("redo"), releaseHint: $("release-hint"),
                        prevDay: $("prev-day"),
                        nextDay: $("next-day"),
                        workDate: $("work-date"),
                        app: document.querySelector(".app-container"),
                        notesEditor: $("notes-editor"),
                        notesTab: $("notes-tab"), tasksTab: $("tasks-tab"), notesView: $("notes-view"), tasksView: $("tasks-view"), dailyTaskForm: $("daily-task-form"), dailyTaskInput: $("daily-task-input"), dailyTaskList: $("daily-task-list"), dailyTaskCount: $("daily-task-count"), completedDrawer: $("completed-drawer"), completedDrawerHandle: $("completed-drawer-handle"), completedTaskList: $("completed-task-list"), completedTaskCount: $("completed-task-count"), completedClear: $("completed-clear"),
                        totalCounted: $("total-counted"),
                        totalETC: $("total-etc"),
                        themeToggle: $("theme-toggle"),
                        contrastToggle: $("contrast-toggle"),
                        autosaveToggle: $("autosave-toggle"),
                        alarmsButton: $("alarms-button"),
                        alarmsModal: $("alarms-modal"),
                        alarmsList: $("alarms-list"),
                        alarmAdd: $("alarm-add"),
                        alarmAlertModal: $("alarm-alert-modal"),
                        alarmAlertMessage: $("alarm-alert-message"),
                        alarmAlertOK: $("alarm-alert-ok"),
                        newHistoryModal: $("new-history-modal"),
                        newHistoryCancel: $("new-history-cancel"),
                        newHistoryConfirm: $("new-history-confirm"),
                        fileMenu: $("file-menu"),
                        fileMenuButton: $("file-menu-button"),
                        fileMenuPopover: $("file-menu-popover"),
                        preferencesButton: $("preferences-button"),
                        sheetOutButton: $("sheet-out-button"),
                        sheetOutModal: $("sheet-out-modal"),
                        sheetOutClose: $("sheet-out-close"),
                        sheetOutDate: $("sheet-out-date"),
                        sheetOutContent: $("sheet-out-content"),
                        preferencesModal: $("preferences-modal"),
                        preferencesClose: $("preferences-close"),
                        categoryList: $("category-list"),
                        helpMenu: $("help-menu"),
                        helpMenuButton: $("help-menu-button"),
                        helpMenuPopover: $("help-menu-popover"),
                        helpButton: $("help-button"),
                        changelogButton: $("changelog-button"),
                          feedbackButton: $("feedback-button"), feedbackModal: $("feedback-modal"), feedbackClose: $("feedback-close"), feedbackForm: $("feedback-form"), feedbackType: $("feedback-type"), feedbackText: $("feedback-text"), feedbackCount: $("feedback-count"), feedbackExport: $("feedback-export"),
                        docsModal: $("docs-modal"),
                        docsTitle: $("docs-title"),
                        docsClose: $("docs-close"),
                        docsSidebar: $("docs-sidebar"),
                        docsContent: $("docs-content"),
                    };
                const timelineMenu = $("timeline-menu-template").content.firstElementChild.cloneNode(true);
                D.fileMenu.after(timelineMenu);
                D.timelineMenu = timelineMenu;
                D.timelineMenuButton = timelineMenu.querySelector("#timeline-menu-button");
                D.timelineMenuPopover = timelineMenu.querySelector("#timeline-menu-popover");
                D.openTimelinesButton = timelineMenu.querySelector("#open-timelines");
                // localStorage keys. KEY stores dated timesheet history; GLOBAL_ALARMS_KEY stores
                // alarms independently of the selected date; LEGACY_KEY supports one-time migration.
                const KEY = "timesheetx_v6_history",
                    GLOBAL_ALARMS_KEY = "timesheetx_global_alarms_v1",
                    LEGACY_KEY = "timesheetx_v5",
                    DEFAULT_DAY_BOUNDS_KEY = "timesheetx_default_day_bounds_v1",
                    DEFAULT_DAY_START = 8,
                    DEFAULT_DAY_END = 17,
                    // Minutes-to-pixels scale. MH is retained for compatibility but current geometry
                    // directly relies on the same 1 minute == 1 pixel convention.
                    MH = 1,
                    // Aqua-style task fills. Parallel arrays below provide matching borders,
                    // preview dots, and human-readable names for the color-cycle button.
                    PALETTE = [
                        "linear-gradient(#78bdff 0%,#398ee8 42%,#1264bf 49%,#287bd2 82%,#69adf2 100%)",
                        "linear-gradient(#c8a7ff 0%,#9466db 42%,#6332a8 49%,#7d4fc2 82%,#b993ef 100%)",
                        "linear-gradient(#ff9aa2 0%,#e85b67 42%,#b72331 49%,#d43e4b 82%,#f47b84 100%)",
                        "linear-gradient(#ffc27a 0%,#eb8a32 42%,#b8550e 49%,#d56d1c 82%,#f2a654 100%)",
                        "linear-gradient(#91dda5 0%,#4eae69 42%,#24783c 49%,#379451 82%,#72c789 100%)",
                    ], COLOR_BORDERS=["#315f8d","#54268c","#98202c","#9b470b","#1f6b35"], COLOR_DOTS=["#287bd2","#7d4fc2","#d43e4b","#d56d1c","#379451"], COLOR_NAMES=["blue","violet","red","orange","green"], DEFAULT_CATEGORY_NAMES=["Blue","Violet","Red","Orange","Green"], CATEGORY_KEY="timesheetx_categories_v2", LEGACY_CATEGORY_KEY="timesheetx_categories_v1";
                const DEFAULT_CATEGORIES=DEFAULT_CATEGORY_NAMES.map((name,i)=>({id:`default-${i}`,name,color:COLOR_DOTS[i],gradient:PALETTE[i],border:COLOR_BORDERS[i]}));
                let defaultDayStart = DEFAULT_DAY_START,
                    defaultDayEnd = DEFAULT_DAY_END;
                try {
                    const savedBounds = JSON.parse(localStorage.getItem(DEFAULT_DAY_BOUNDS_KEY));
                    const isBoundary = (value, min, max) =>
                        Number.isFinite(value) && value >= min && value <= max && Number.isInteger(value * 2);
                    if (
                        savedBounds &&
                        isBoundary(savedBounds.start, 5, 10.5) &&
                        isBoundary(savedBounds.end, 15, 21) &&
                        savedBounds.start < savedBounds.end
                    ) {
                        defaultDayStart = savedBounds.start;
                        defaultDayEnd = savedBounds.end;
                    }
                } catch (error) {
                    console.error(error);
                }
                let categories=DEFAULT_CATEGORIES.map(x=>({...x}));
                let categoryIndex = new Map(categories.map(category => [category.id, category]));
                const refreshCategoryIndex = () => { categoryIndex = new Map(categories.map(category => [category.id, category])); };
                const categoryForTask=(task)=>categoryIndex.get(task.categoryId)||categories[Number.isFinite(+task.colorIndex)?+task.colorIndex:0]||categories[0];
                const categoryName=(task)=>categoryForTask(task)?.name||"Uncategorized";
                // Convert a local Date into YYYY-MM-DD without UTC conversion. Using toISOString()
                // here would be wrong near midnight because it converts to UTC first.
                const localDateKey = (date = new Date()) => {
                    const y = date.getFullYear(),
                        m = String(date.getMonth() + 1).padStart(2, "0"),
                        d = String(date.getDate()).padStart(2, "0");
                    return `${y}-${m}-${d}`;
                };
                // Mutable application state for the selected day and active pointer operations.
                // `tasks` contains the current day only; `history` contains snapshots for all dates.
                let selectedDate = localDateKey(),
                    history = {},
                    dayStart = DEFAULT_DAY_START,
                    dayEnd = DEFAULT_DAY_END,
                    tasks = [],
                    colorIndex = 0,
                    drawing = false,
                    drawingAllowOverlap = false,
                    overlapDragCandidate = null,
                    drawY = 0,
                    ghost = null,
                    resize = null,
                    notes = "",
                    dailyTasks = { active: [], completed: [] },
                    alarms = [],
                    feedback = [],
                    alarmDraft = [],
                    alertedAlarms = new Set(),
                    autosaveEnabled = true, dirty = false, pendingDays = new Map(), undoStack = [], redoStack = [], historyStateBusy = false;
                // Format decimal clock hours such as 8.5 as "8:30 AM".
                const timeLabel = (h) => {
                    const hour = Math.floor(h),
                        min = h % 1 ? "30" : "00";
                    return `${hour % 12 || 12}:${min} ${hour >= 12 ? "PM" : "AM"}`;
                };
                // Populate day-boundary selectors in half-hour increments.
                const addBoundaryOptions = (select, min, max, selected) => {
                    for (let h = min; h <= max; h += 0.5)
                        select.add(new Option(timeLabel(h), h, false, h === selected));
                };
                [D.start, D.defaultDayStart].forEach((select) => addBoundaryOptions(select, 5, 10.5, defaultDayStart));
                [D.end, D.defaultDayEnd].forEach((select) => addBoundaryOptions(select, 15, 21, defaultDayEnd));
                // Snap arbitrary minute/pixel distances to the nearest 30-minute boundary.
                const snap = (m) => Math.round(m / 30) * 30,
                    fmt = (h) => `${h.toFixed(1)}hr`,
                    // Create a persistence-safe copy of the current day. Temporary UI-only fields
                    // such as editing/isNew/original are removed before writing to localStorage.
                    snapshotDay = () => ({
                        dayStart,
                        dayEnd,
                        tasks: tasks.map((t) => {
                            const clean = { ...t };
                            delete clean.editing;
                            delete clean.isNew;
                            delete clean.original;
                            return clean;
                        }),
                        colorIndex,
                        notes,
                        dailyTasks: structuredClone(dailyTasks),
                    }),
                    // Persist the current day and global alarms, then update the status text.
                    save = (force = false) => {
                        const day = snapshotDay();
                        pendingDays.set(selectedDate, day);
                        dirty = true;
                        if (!autosaveEnabled && !force) { D.status.textContent="Unsaved changes"; D.status.className="status save-state-dirty"; return false; }
                        try {
                            // A single storage write commits both history and alarms. Keep all
                            // unsaved dates in the same record, including dates visited earlier.
                            const next = {...history, ...Object.fromEntries(pendingDays)};
                            localStorage.setItem(KEY, JSON.stringify({version:10,history:next,alarms,feedback}));
                            history = next;
                            pendingDays.clear();
                            dirty = false;
                            D.status.textContent=`Saved ${selectedDate}`;
                            D.status.className="status";
                            return true;
                        } catch(error) {
                            console.error(error);
                            dirty = true;
                            D.status.textContent="Save failed - export a backup";
                            D.status.className="status save-state-error";
                            showHint("Browser storage could not be updated. Current edits remain open; export a backup.",9000);
                            return false;
                        }
                    };
                // Notes are edited as rich text but stored as Markdown. Existing HTML backups are
                // sanitized and converted when loaded, so their supported formatting remains visible.
                const NotesController = (() => {
                    const ALLOWED_TAGS = new Set([
                        "BR", "DIV", "P", "H1", "H2", "H3", "H4", "H5", "H6",
                        "B", "STRONG", "I", "EM", "U", "S", "DEL", "CODE", "UL", "OL", "LI",
                    ]);

                    function sanitizeHTML(html) {
                        const template = document.createElement("template");
                        template.innerHTML = typeof html === "string" ? html : "";

                        const cleanNode = (node) => {
                            if (node.nodeType === Node.TEXT_NODE) {
                                return document.createTextNode(node.textContent || "");
                            }
                            if (node.nodeType !== Node.ELEMENT_NODE) return null;

                            const children = [...node.childNodes]
                                .map(cleanNode)
                                .filter(Boolean);
                            if (!ALLOWED_TAGS.has(node.tagName)) {
                                const fragment = document.createDocumentFragment();
                                fragment.append(...children);
                                return fragment;
                            }

                            const clean = document.createElement(node.tagName.toLowerCase());
                            clean.append(...children);
                            return clean;
                        };

                        const output = document.createElement("div");
                        [...template.content.childNodes]
                            .map(cleanNode)
                            .filter(Boolean)
                            .forEach((node) => output.append(node));
                        return output.innerHTML;
                    }

                    const escapeMarkdown = (text) => text.replace(/\u00a0/g, " ").replace(/([\\`*_~])/g, "\\$1");

                    function serializeInline(node) {
                        if (node.nodeType === Node.TEXT_NODE) return escapeMarkdown(node.textContent || "");
                        if (node.nodeType !== Node.ELEMENT_NODE) return "";
                        const content = [...node.childNodes].map(serializeInline).join("");
                        switch (node.tagName) {
                            case "BR": return "  \n";
                            case "B": case "STRONG": return `**${content}**`;
                            case "I": case "EM": return `*${content}*`;
                            case "U": return `<u>${content}</u>`;
                            case "S": case "DEL": return `~~${content}~~`;
                            case "CODE": return `\`${content}\``;
                            default: return content;
                        }
                    }

                    function serializeBlock(node) {
                        if (node.nodeType === Node.TEXT_NODE) return escapeMarkdown(node.textContent || "");
                        if (node.nodeType !== Node.ELEMENT_NODE) return "";
                        if (node.tagName === "UL" || node.tagName === "OL") {
                            return [...node.children].filter((child) => child.tagName === "LI")
                                .map((item, index) => `${node.tagName === "UL" ? "-" : `${index + 1}.`} ${serializeInline(item)}`)
                                .join("\n");
                        }
                        const content = [...node.childNodes].map(serializeInline).join("").trimEnd();
                        const heading = /^H([1-6])$/.exec(node.tagName);
                        return heading ? `${"#".repeat(Number(heading[1]))} ${content}` : content;
                    }

                    function toMarkdown(html) {
                        const clean = document.createElement("div");
                        clean.innerHTML = sanitizeHTML(html);
                        return [...clean.childNodes].map(serializeBlock).filter(Boolean).join("\n\n");
                    }

                    function appendInline(parent, text) {
                        const pattern = /\\([\\`*_~])|(\*\*|__)(.+?)\2|(\*|_)(.+?)\4|~~(.+?)~~|`([^`]+)`|<u>(.*?)<\/u>/g;
                        let offset = 0;
                        const appendText = (value) => { if (value) parent.append(document.createTextNode(value)); };
                        for (const match of text.matchAll(pattern)) {
                            appendText(text.slice(offset, match.index));
                            if (match[1]) {
                                appendText(match[1]);
                            } else {
                                const tag = match[2] ? "strong" : match[4] ? "em" : match[6] ? "s" : match[7] ? "code" : "u";
                                const element = document.createElement(tag);
                                if (tag === "code") element.textContent = match[7];
                                else appendInline(element, match[2] ? match[3] : match[4] ? match[5] : match[6] ? match[6] : match[8]);
                                parent.append(element);
                            }
                            offset = match.index + match[0].length;
                        }
                        appendText(text.slice(offset));
                    }

                    function renderMarkdown(markdown) {
                        const lines = (markdown || "").replace(/\r\n?/g, "\n").split("\n");
                        const output = document.createElement("div");
                        const isBlockStart = (line) => /^(#{1,6})\s|^\s*[-+*]\s|^\s*\d+\.\s/.test(line);
                        for (let index = 0; index < lines.length;) {
                            const line = lines[index];
                            if (!line.trim()) { index++; continue; }
                            const heading = /^(#{1,6})\s+(.*)$/.exec(line);
                            if (heading) {
                                const element = document.createElement(`h${heading[1].length}`);
                                appendInline(element, heading[2]);
                                output.append(element);
                                index++;
                                continue;
                            }
                            const listItem = /^\s*([-+*]|\d+\.)\s+(.*)$/.exec(line);
                            if (listItem) {
                                const ordered = /^\d/.test(listItem[1]);
                                const list = document.createElement(ordered ? "ol" : "ul");
                                while (index < lines.length) {
                                    const current = /^\s*([-+*]|\d+\.)\s+(.*)$/.exec(lines[index]);
                                    if (!current || /^\d/.test(current[1]) !== ordered) break;
                                    const item = document.createElement("li");
                                    appendInline(item, current[2]);
                                    list.append(item);
                                    index++;
                                }
                                output.append(list);
                                continue;
                            }
                            const paragraph = document.createElement("div");
                            const content = [];
                            while (index < lines.length && lines[index].trim() && !isBlockStart(lines[index])) {
                                content.push(lines[index++]);
                            }
                            appendInline(paragraph, content.join(" "));
                            output.append(paragraph);
                        }
                        return output.innerHTML;
                    }

                    function fromStored(value) {
                        if (/<\/?(?:div|p|h[1-6]|br|strong|b|em|i|u|ul|ol|li)\b/i.test(value)) {
                            return toMarkdown(value);
                        }
                        return value;
                    }

                    function applyMarkdownShortcut(editor, event) {
                        if (event.isComposing || event.data !== " ") return;
                        const selection = window.getSelection();
                        if (!selection || !selection.rangeCount) return;
                        const range = selection.getRangeAt(0);
                        if (!range.collapsed || !editor.contains(range.startContainer) || range.startContainer.nodeType !== Node.TEXT_NODE) return;
                        const textNode = range.startContainer;
                        const before = textNode.textContent.slice(0, range.startOffset).replace(/\u00a0/g, " ");
                        const block = textNode.parentElement?.closest("div, p, h1, h2, h3, h4, h5, h6, li");
                        if (!block || (block !== editor && !editor.contains(block)) || block.textContent.replace(/\u00a0/g, " ") !== before) return;
                        const heading = /^(#{1,6}) $/.exec(before);
                        const bullet = /^([-+*]) $/.exec(before);
                        const numbered = /^(\d+)\. $/.exec(before);
                        if (heading || bullet || numbered) {
                            const replacement = heading
                                ? document.createElement(`h${heading[1].length}`)
                                : document.createElement(bullet ? "ul" : "ol");
                            if (heading) replacement.append(document.createElement("br"));
                            else {
                                const item = document.createElement("li");
                                item.append(document.createElement("br"));
                                replacement.append(item);
                            }
                            if (block === editor) editor.replaceChildren(replacement);
                            else block.replaceWith(replacement);
                            const target = heading ? replacement : replacement.querySelector("li");
                            const nextRange = document.createRange();
                            nextRange.selectNodeContents(target);
                            nextRange.collapse(false);
                            selection.removeAllRanges();
                            selection.addRange(nextRange);
                            return;
                        }
                        const inline = /(\*\*|__)(.+?)\1 $|(\*|_)(.+?)\3 $|~~(.+?)~~ $|`(.+?)` $/.exec(before);
                        if (!inline || range.startOffset !== textNode.length) return;
                        const content = inline[2] || inline[4] || inline[5] || inline[6];
                        const tag = inline[2] ? "strong" : inline[4] ? "em" : inline[5] ? "s" : "code";
                        const start = range.startOffset - inline[0].length;
                        const replacement = document.createElement(tag);
                        replacement.textContent = content;
                        const tokenRange = document.createRange();
                        tokenRange.setStart(textNode, start);
                        tokenRange.setEnd(textNode, range.startOffset - 1);
                        tokenRange.deleteContents();
                        tokenRange.insertNode(replacement);
                        const caret = document.createRange();
                        const trailingSpace = replacement.nextSibling;
                        if (trailingSpace?.nodeType === Node.TEXT_NODE && trailingSpace.textContent.startsWith(" ")) {
                            caret.setStart(trailingSpace, 1);
                        } else {
                            caret.setStartAfter(replacement);
                        }
                        caret.collapse(true);
                        selection.removeAllRanges();
                        selection.addRange(caret);
                    }

                    return { sanitizeHTML, toMarkdown, renderMarkdown, fromStored, applyMarkdownShortcut };
                })();

                
                function showHint(message,duration=4200){D.releaseHint.textContent=message;D.releaseHint.hidden=false;clearTimeout(showHint.timer);showHint.timer=setTimeout(()=>D.releaseHint.hidden=true,duration)}
                function currentSnapshot(label="change"){return{label,selectedDate,dayStart,dayEnd,tasks:structuredClone(tasks),colorIndex,notes,dailyTasks:structuredClone(dailyTasks),history:structuredClone(history),pendingDays:structuredClone([...pendingDays]),alarms:structuredClone(alarms),categories:structuredClone(categories)}}
                function updateHistoryMenus(){D.undo.disabled=!undoStack.length;D.redo.disabled=!redoStack.length;D.undo.querySelector(".file-menu-label").textContent=undoStack.length?`Undo ${undoStack.at(-1).label}`:"Undo";D.redo.querySelector(".file-menu-label").textContent=redoStack.length?`Redo ${redoStack.at(-1).label}`:"Redo"}
                function captureState(label){if(historyStateBusy)return;undoStack.push(currentSnapshot(label));if(undoStack.length>50)undoStack.shift();redoStack=[];updateHistoryMenus()}
                function applySnapshot(item){historyStateBusy=true;selectedDate=item.selectedDate;dayStart=item.dayStart;dayEnd=item.dayEnd;tasks=item.tasks;colorIndex=item.colorIndex;notes=item.notes;dailyTasks=item.dailyTasks||{active:[],completed:[]};history=item.history;pendingDays=new Map(item.pendingDays||[]);alarms=item.alarms;categories=item.categories;refreshCategoryIndex();storeCategories();renderCategoryPreferences();D.notesEditor.innerHTML=NotesController.renderMarkdown(notes);renderDailyTasks();D.start.value=dayStart;D.end.value=dayEnd;D.workDate.value=selectedDate;grid();save(true);historyStateBusy=false}
                function undo(){const item=undoStack.pop();if(!item)return;redoStack.push(currentSnapshot(item.label));applySnapshot(item);updateHistoryMenus();showHint(`Undid ${item.label}.`)}
                function redo(){const item=redoStack.pop();if(!item)return;undoStack.push(currentSnapshot(item.label));applySnapshot(item);updateHistoryMenus();showHint(`Redid ${item.label}.`)}

                // Validate imported/stored alarm data and fill missing modern fields. Invalid times
                // return null so callers can filter malformed records safely.
                const normalizeAlarm = (item, fallbackDate = localDateKey()) => {
                    if (!item || !/^\d{2}:\d{2}$/.test(item.time || "")) return null;
                    return {
                        id: typeof item.id === "string" ? item.id : crypto.randomUUID(),
                        time: item.time,
                        label: typeof item.label === "string" ? item.label.slice(0, 80) : "Alarm",
                        createdDate: typeof item.createdDate === "string" ? item.createdDate : fallbackDate,
                        repeatDays: Array.isArray(item.repeatDays)
                            ? item.repeatDays.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6)
                            : [],
                    };
                };
                // Load global alarms, migrate old per-day alarms from history, deduplicate by ID,
                // sort by time, and include the migrated representation on the next save.
                const loadGlobalAlarms = () => {
                    const collected = [];
                    const add = (item, dateKey) => {
                        const alarm = normalizeAlarm(item, dateKey);
                        if (!alarm) return;
                        if (!collected.some((existing) => existing.id === alarm.id)) collected.push(alarm);
                    };
                    try {
                        // Current-format records include alarms in the history commit. Read
                        // the separate key only when migrating a pre-v9 record.
                        const stored = JSON.parse(localStorage.getItem(KEY));
                        const saved = Array.isArray(stored?.alarms)
                            ? stored.alarms : JSON.parse(localStorage.getItem(GLOBAL_ALARMS_KEY));
                        if (Array.isArray(saved)) saved.forEach((item) => add(item));
                    } catch (error) { console.error(error); }
                    Object.entries(history).forEach(([dateKey, day]) => {
                        if (Array.isArray(day?.alarms)) day.alarms.forEach((item) => add(item, dateKey));
                        if (day && typeof day === "object") delete day.alarms;
                    });
                    alarms = collected.sort((a, b) => a.time.localeCompare(b.time));
                };
                // Copy one date's saved snapshot into the mutable working state and update controls.
                function applyDay(dateKey) {
                    selectedDate = dateKey;
                    const x = pendingDays.get(selectedDate) || history[selectedDate];
                    dayStart =
                        x && Number.isFinite(+x.dayStart) ? +x.dayStart : defaultDayStart;
                    dayEnd = x && Number.isFinite(+x.dayEnd) ? +x.dayEnd : defaultDayEnd;
                    tasks =
                        x && Array.isArray(x.tasks)
                            ? x.tasks.map((t, index) => ({ ...t, stackOrder: Number.isFinite(+t.stackOrder) ? +t.stackOrder : index }))
                            : [];
                    colorIndex =
                        x && Number.isFinite(+x.colorIndex) ? +x.colorIndex : 0;
                    notes = NotesController.fromStored(x && typeof x.notes === "string" ? x.notes : "");
                    dailyTasks = normalizeDailyTasks(x?.dailyTasks);
                    D.notesEditor.innerHTML = NotesController.renderMarkdown(notes);
                    renderDailyTasks();
                    D.start.value = dayStart;
                    D.end.value = dayEnd;
                    D.workDate.value = selectedDate;
                }
                // Load version-6 history. If absent, migrate the older single-day version-5 record.
                // Corrupt JSON is logged rather than stopping the rest of the interface from loading.
                function load() {
                    try {
                        const stored = JSON.parse(localStorage.getItem(KEY));
                        if (
                            stored &&
                            stored.history &&
                            typeof stored.history === "object"
                        ) {
                            history = stored.history;
                        } else {
                            const old = JSON.parse(
                                localStorage.getItem(LEGACY_KEY),
                            );
                            if (old) {
                                history[selectedDate] = {
                                    dayStart: +old.dayStart || defaultDayStart,
                                    dayEnd: +old.dayEnd || defaultDayEnd,
                                    tasks: Array.isArray(old.tasks)
                                        ? old.tasks
                                        : [],
                                    colorIndex: +old.colorIndex || 0,
                                };
                                localStorage.setItem(
                                    KEY,
                                    JSON.stringify({ version: 6, history }),
                                );
                                // A completed migration must not run again after New History.
                                localStorage.removeItem(LEGACY_KEY);
                            }
                        }
                    } catch (e) {
                        console.error(e);
                    }
                    loadGlobalAlarms();
                    applyDay(selectedDate);
                }
                // Repair task data before every render: enforce valid bounds, 30-minute minimums,
                // default names, stable stack order, and chronological sorting.
                function normalize() {
                    const totalMinutes = Math.max(30, Math.round((dayEnd - dayStart) * 60));
                    let cursor = 0;
                    tasks = tasks.filter((t) => t && typeof t === "object");
                    let nextOrder = tasks.reduce((m,t) => Number.isFinite(+t.stackOrder) ? Math.max(m,+t.stackOrder+1) : m, 0);
                    tasks.forEach((t) => {
                        t.stackOrder = Number.isFinite(+t.stackOrder) ? +t.stackOrder : nextOrder++;
                        const rs=Number(t.startMinutes), rh=Number(t.hours);
                        t.startMinutes=Math.max(0,Math.min(totalMinutes-30,Number.isFinite(rs)?snap(rs):cursor));
                        const mins=Number.isFinite(rh)?snap(rh*60):30;
                        t.hours=Math.max(.5,Math.min((totalMinutes-t.startMinutes)/60,mins/60));
                        t.name=typeof t.name==="string"?t.name:"Untitled Segment";
                        cursor=Math.max(cursor,t.startMinutes+t.hours*60);
                    });
                    tasks.sort((a,b)=>a.startMinutes-b.startMinutes||a.stackOrder-b.stackOrder);
                }
                let timelineLinkSourceId = null;
                const timelineRecords = () => {
                    const days = { ...history, ...Object.fromEntries(pendingDays), [selectedDate]: { dayStart, tasks } };
                    return Object.entries(days).flatMap(([date, day]) =>
                        Array.isArray(day?.tasks)
                            ? day.tasks.filter((task) => task && typeof task === "object").map((task) => ({ date, dayStart: Number(day.dayStart) || DEFAULT_DAY_START, task }))
                            : [],
                    );
                };
                const TimelineController = (() => {
                    const timelineWindows = new Map();
                    const OPEN_TIMELINES_ID = "open-timelines";
                    let openMenu = null, openMenuButton = null;
                    const sortRecords = (a, b) => a.date.localeCompare(b.date) || a.task.startMinutes - b.task.startMinutes || (a.task.stackOrder || 0) - (b.task.stackOrder || 0);
                    const cleanTask = (task) => {
                        const clean = { ...task };
                        delete clean.editing;
                        delete clean.isNew;
                        delete clean.original;
                        return clean;
                    };
                    const getOpenTimelines = () => {
                        const groups = new Map();
                        timelineRecords().forEach((record) => {
                            if (!record.task.timelineId) return;
                            if (!groups.has(record.task.timelineId)) groups.set(record.task.timelineId, []);
                            groups.get(record.task.timelineId).push(record);
                        });
                        return [...groups.entries()].map(([id, records]) => {
                            const byId = new Map(records.filter(({ task }) => task.id).map(({ task }) => [task.id, task]));
                            const parents = new Set();
                            records.forEach(({ task }) => {
                                (Array.isArray(task.timelineParents) ? task.timelineParents : [])
                                    .filter((parentId) => byId.has(parentId))
                                    .forEach((parentId) => parents.add(parentId));
                            });
                            const openBranches = records
                                .filter(({ task }) => task.id && !parents.has(task.id) && !task.timelineCompleted)
                                .map(({ date, task }) => ({ name: task.name || "Untitled Segment", date }));
                            return {
                                id,
                                name: records.find(({ task }) => task.timelineName)?.task.timelineName || "",
                                entryCount: records.length,
                                openBranches,
                            };
                        }).filter((timeline) => timeline.openBranches.length);
                    };
                    const sendOpenTimelinesData = (targetWindow) => {
                        const popup = targetWindow || timelineWindows.get(OPEN_TIMELINES_ID);
                        if (!popup || popup.closed) return;
                        popup.postMessage({
                            type: "timesheetx:open-timelines-data",
                            timelineId: OPEN_TIMELINES_ID,
                            timelines: getOpenTimelines(),
                        }, "*");
                    };
                    const closeMenu = (restoreFocus = false) => {
                        openMenu?.remove();
                        openMenu = null;
                        if (openMenuButton) {
                            openMenuButton.setAttribute("aria-expanded", "false");
                            if (restoreFocus) openMenuButton.focus();
                        }
                        openMenuButton = null;
                    };
                    const unlink = (task) => {
                        if (!task.timelineId) return;
                        const oldTimelineId = task.timelineId;
                        captureState("unlink timeline entry");
                        timelineRecords().forEach(({ task: entry }) => {
                            if (entry.id === task.id) {
                                delete entry.timelineId;
                                delete entry.timelineParents;
                            } else if (Array.isArray(entry.timelineParents)) {
                                entry.timelineParents = entry.timelineParents.filter((id) => id !== task.id);
                            }
                        });
                        if (timelineLinkSourceId === task.id) timelineLinkSourceId = null;
                        render();
                        save();
                        sendTimelineData(oldTimelineId);
                        showHint(`Unlinked "${task.name || "Untitled Segment"}" from its timeline.`);
                    };
                    const terminateBranch = (task) => {
                        captureState(task.timelineCompleted ? "reopen timeline branch" : "terminate timeline branch");
                        task.timelineCompleted = !task.timelineCompleted;
                        if (task.timelineCompleted && timelineLinkSourceId === task.id) timelineLinkSourceId = null;
                        render();
                        save();
                        if (task.timelineId) sendTimelineData(task.timelineId);
                        showHint(task.timelineCompleted ? `Branch "${task.name || "Untitled Segment"}" marked completed.` : "Timeline branch reopened.");
                    };
                    const toggleMenu = (button, task) => {
                        if (openMenuButton === button) {
                            closeMenu();
                            return;
                        }
                        closeMenu();
                        const menu = document.createElement("div");
                        menu.className = "timeline-entry-menu";
                        menu.setAttribute("role", "menu");
                        const items = [];
                        if (timelineLinkSourceId) {
                            const source = timelineRecords().find(({ task: entry }) => entry.id === timelineLinkSourceId)?.task;
                            const wouldExtendCompletedBranch = !source?.timelineId && Boolean(task.timelineId);
                            items.push({
                                label: timelineLinkSourceId === task.id ? "Cancel linking" : "Link to selected entry",
                                action: () => select(task),
                                disabled: Boolean(task.timelineCompleted && timelineLinkSourceId !== task.id && wouldExtendCompletedBranch),
                                title: task.timelineCompleted && wouldExtendCompletedBranch ? "Reopen this branch before extending it" : "",
                            });
                            if (task.timelineId) items.push({ label: "Unlink", action: () => unlink(task) });
                        } else if (task.timelineId) {
                            items.push({ label: "Unlink", action: () => unlink(task) });
                        } else {
                            items.push({
                                label: "Link",
                                action: () => beginLink(task),
                                disabled: Boolean(task.timelineCompleted),
                                title: task.timelineCompleted ? "Reopen this branch before linking it" : "",
                            });
                        }
                        items.push({ label: "View timeline", action: () => open(task) });
                        items.push({
                            label: task.timelineCompleted ? "Reopen branch" : "Terminate branch",
                            action: () => terminateBranch(task),
                        });
                        items.forEach((item) => {
                            const option = document.createElement("button");
                            option.type = "button";
                            option.className = "timeline-entry-menu-item";
                            option.textContent = item.label;
                            option.disabled = Boolean(item.disabled);
                            if (item.title) option.title = item.title;
                            option.setAttribute("role", "menuitem");
                            option.addEventListener("click", () => {
                                closeMenu();
                                item.action();
                            });
                            menu.append(option);
                        });
                        menu.addEventListener("keydown", (event) => {
                            const options = [...menu.querySelectorAll("button:not(:disabled)")];
                            const index = options.indexOf(document.activeElement);
                            if (event.key === "Escape") {
                                event.preventDefault();
                                event.stopPropagation();
                                closeMenu(true);
                            } else if (event.key === "ArrowDown" && options.length) {
                                event.preventDefault();
                                options[(index + 1 + options.length) % options.length].focus();
                            } else if (event.key === "ArrowUp" && options.length) {
                                event.preventDefault();
                                options[(index - 1 + options.length) % options.length].focus();
                            }
                        });
                        document.body.append(menu);
                        const buttonRect = button.getBoundingClientRect(), menuRect = menu.getBoundingClientRect();
                        const left = Math.max(8, Math.min(buttonRect.left, innerWidth - menuRect.width - 8));
                        const top = buttonRect.bottom + menuRect.height + 8 > innerHeight
                            ? Math.max(8, buttonRect.top - menuRect.height - 5)
                            : buttonRect.bottom + 5;
                        menu.style.left = `${left}px`;
                        menu.style.top = `${top}px`;
                        button.setAttribute("aria-expanded", "true");
                        openMenu = menu;
                        openMenuButton = button;
                        requestAnimationFrame(() => menu.querySelector("button:not(:disabled)")?.focus());
                    };
                    document.addEventListener("pointerdown", (event) => {
                        if (openMenu && !openMenu.contains(event.target) && event.target !== openMenuButton) closeMenu();
                    });
                    const beginLink = (task) => {
                        if (task.timelineCompleted) {
                            showHint("Reopen this completed branch before linking it.");
                            return;
                        }
                        if (!task.id) {
                            captureState("start timeline link");
                            task.id = crypto.randomUUID();
                            save();
                        }
                        timelineLinkSourceId = task.id;
                        render();
                        showHint(`Select another entry's timeline button to branch from "${task.name || "Untitled Segment"}".`);
                    };
                    const hasAncestor = (task, ancestorId, byId, seen = new Set()) => {
                        for (const parentId of Array.isArray(task.timelineParents) ? task.timelineParents : []) {
                            if (parentId === ancestorId) return true;
                            if (seen.has(parentId)) continue;
                            seen.add(parentId);
                            const parent = byId.get(parentId);
                            if (parent && hasAncestor(parent, ancestorId, byId, seen)) return true;
                        }
                        return false;
                    };
                    const sendTimelineData = (timelineId, targetWindow) => {
                        const entries = timelineRecords()
                            .filter((record) => record.task.timelineId === timelineId)
                            .sort(sortRecords)
                            .map(({ date, dayStart: start, task }) => {
                                return { date, dayStart: start, task: cleanTask(task) };
                            });
                        const message = { type: "timesheetx:timeline-data", timelineId, entries };
                        if (targetWindow) {
                            targetWindow.postMessage(message, "*");
                            sendOpenTimelinesData();
                            return;
                        }
                        const popup = timelineWindows.get(timelineId);
                        if (popup && !popup.closed) popup.postMessage(message, "*");
                        sendOpenTimelinesData();
                    };
                    const renameTimeline = (timelineId, name) => {
                        const records = timelineRecords().filter(({ task }) => task.timelineId === timelineId);
                        if (!records.length) return;
                        const normalizedName = typeof name === "string" ? name.trim().slice(0, 80) : "";
                        if (records.every(({ task }) => (task.timelineName || "") === normalizedName)) return;
                        captureState("rename timeline");
                        records.forEach(({ task }) => {
                            if (normalizedName) task.timelineName = normalizedName;
                            else delete task.timelineName;
                        });
                        render();
                        save();
                        sendTimelineData(timelineId);
                    };
                    const linkEntries = (sourceId, targetRef) => {
                        const records = timelineRecords();
                        const byId = new Map(records.filter((record) => record.task.id).map((record) => [record.task.id, record.task]));
                        const source = byId.get(sourceId);
                        const target = typeof targetRef === "string" ? byId.get(targetRef) : targetRef;
                        if (!source || !target) return { ok: false, message: "The selected timeline entry is no longer available." };
                        const targetId = target.id || crypto.randomUUID();
                        if (sourceId === targetId) return { ok: false, message: "An entry cannot link to itself." };
                        const [parent, child] = !source.timelineId && target.timelineId ? [target, source] : [source, target];
                        if (parent.timelineCompleted) return { ok: false, message: "Reopen the completed branch before adding entries to it." };
                        if (hasAncestor(parent, child.id || targetId, byId)) return { ok: false, message: "That link would create a timeline cycle." };
                        captureState("link timeline entries");
                        target.id = targetId;
                        const timelineName = (source.timelineId && records.find(({ task }) => task.timelineId === source.timelineId && task.timelineName)?.task.timelineName) ||
                            (target.timelineId && records.find(({ task }) => task.timelineId === target.timelineId && task.timelineName)?.task.timelineName);
                        const previousIds = new Set([source.timelineId, target.timelineId].filter(Boolean));
                        const timelineId = source.timelineId || target.timelineId || crypto.randomUUID();
                        records.forEach(({ task: entry }) => {
                            if (previousIds.has(entry.timelineId)) {
                                entry.timelineId = timelineId;
                                if (timelineName) entry.timelineName = timelineName;
                            }
                        });
                        source.timelineId = timelineId;
                        target.timelineId = timelineId;
                        if (timelineName) {
                            source.timelineName = timelineName;
                            target.timelineName = timelineName;
                        }
                        child.timelineParents = [...new Set([...(Array.isArray(child.timelineParents) ? child.timelineParents : []), parent.id])];
                        timelineLinkSourceId = null;
                        render();
                        save();
                        const message = `Linked "${parent.name || "Untitled Segment"}" to "${child.name || "Untitled Segment"}".`;
                        showHint(message);
                        sendTimelineData(timelineId);
                        return { ok: true, message, timelineId };
                    };
                    const select = (task) => {
                        if (!timelineLinkSourceId) return beginLink(task);
                        if (task.id === timelineLinkSourceId) {
                            timelineLinkSourceId = null;
                            render();
                            showHint("Timeline linking canceled.");
                            return;
                        }
                        const result = linkEntries(timelineLinkSourceId, task);
                        if (!result.ok) {
                            timelineLinkSourceId = null;
                            render();
                            showHint(result.message);
                        }
                    };
                    const open = (task) => {
                        closeMenu();
                        if (!task.id || !task.timelineId) {
                            captureState("open timeline");
                            task.id = task.id || crypto.randomUUID();
                            task.timelineId = task.timelineId || crypto.randomUUID();
                            save();
                        }
                        timelineLinkSourceId = null;
                        render();
                        const timelineId = task.timelineId;
                        const url = new URL("./timeline.html", window.location.href);
                        url.hash = timelineId;
                        const popup = window.open(url.href, `timesheetx-timeline-${timelineId}`, "popup=yes,width=1280,height=800,resizable=yes,scrollbars=yes,toolbar=no,menubar=no,location=no,status=no");
                        if (!popup) {
                            showHint("The timeline window was blocked. Allow pop-up windows for TimeSheetX and try again.", 7000);
                            return;
                        }
                        timelineWindows.set(timelineId, popup);
                        popup.focus();
                    };
                    const openAll = () => {
                        const existing = timelineWindows.get(OPEN_TIMELINES_ID);
                        if (existing && !existing.closed) {
                            sendOpenTimelinesData(existing);
                            existing.focus();
                            return;
                        }
                        const url = new URL("./timeline.html", window.location.href);
                        url.hash = OPEN_TIMELINES_ID;
                        const popup = window.open(url.href, "timesheetx-open-timelines", "popup=yes,width=1080,height=760,resizable=yes,scrollbars=yes,toolbar=no,menubar=no,location=no,status=no");
                        if (!popup) {
                            showHint("The open timelines window was blocked. Allow pop-up windows for TimeSheetX and try again.", 7000);
                            return;
                        }
                        timelineWindows.set(OPEN_TIMELINES_ID, popup);
                        popup.focus();
                    };
                    document.addEventListener("keydown", (event) => {
                        if (event.key === "Escape" && timelineLinkSourceId) {
                            event.preventDefault();
                            timelineLinkSourceId = null;
                            render();
                            showHint("Timeline linking canceled.");
                        }
                    });
                    window.addEventListener("message", (event) => {
                        const data = event.data;
                        if (!data || !data.timelineId || timelineWindows.get(data.timelineId) !== event.source) return;
                        if (data.type === "timesheetx:timeline-ready") {
                            if (data.timelineId === OPEN_TIMELINES_ID) sendOpenTimelinesData(event.source);
                            else sendTimelineData(data.timelineId, event.source);
                        } else if (data.type === "timesheetx:rename-timeline") {
                            renameTimeline(data.targetTimelineId || data.timelineId, data.name);
                        } else if (data.type === "timesheetx:open-timeline" && data.timelineId === OPEN_TIMELINES_ID) {
                            const record = timelineRecords().find(({ task }) => task.timelineId === data.targetTimelineId);
                            if (record) open(record.task);
                        } else if (data.type === "timesheetx:link-entries") {
                            const result = linkEntries(data.sourceId, data.targetId);
                            event.source.postMessage({ type: "timesheetx:link-result", timelineId: data.timelineId, ...result }, "*");
                        }
                    });
                    return { open, openAll, select, toggleMenu, closeMenu, isLinkSource: (task) => task.id === timelineLinkSourceId };
                })();
                // Normalize every task color index and derive its gradient from PALETTE.
                function colorize() {
                    // For each task: coerce colorIndex, wrap it into the palette range (including
                    // negative imported values), save the normalized index, then assign its gradient.
                    tasks.forEach((t)=>{const oldIndex=Number.isFinite(+t.colorIndex)?((+t.colorIndex%Math.max(1,PALETTE.length))+PALETTE.length)%PALETTE.length:0;if(!t.categoryId)t.categoryId=categories[oldIndex]?.id||categories[0]?.id;const c=categoryForTask(t);t.color=c?.gradient||c?.color||"#287bd2";}); }
                // Recreate the blue current-time line only when viewing today and the current time
                // falls inside the selected day bounds. Vertical offset equals minutes since dayStart.
                function updateCurrentTimeLine() {
                    D.grid.querySelector(".current-time-line")?.remove();
                    const now = new Date();
                    if (selectedDate !== localDateKey(now)) return;
                    const currentMinutes = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60,
                        startMinutes = dayStart * 60,
                        endMinutes = dayEnd * 60;
                    if (currentMinutes < startMinutes || currentMinutes > endMinutes) return;
                    const line = document.createElement("div"),
                        label = document.createElement("span");
                    line.className = "current-time-line";
                    line.style.top = `${currentMinutes - startMinutes}px`;
                    label.className = "current-time-label";
                    label.textContent = now.toLocaleTimeString([], {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                    });
                    line.append(label);
                    D.grid.append(line);
                }
                // Rebuild clock markers for the selected bounds, then render tasks and live time.
                function grid() {
                    D.grid.innerHTML = "";
                    const total = Math.round((dayEnd - dayStart) * 60);
                    D.grid.style.height = `${total}px`;
                    const markers=document.createDocumentFragment();
                    for (let o = 0; o <= total; o += 30) {
                        const absolute = Math.round(dayStart * 60) + o,
                            h = Math.floor(absolute / 60) % 24,
                            m = absolute % 60,
                            mark = document.createElement("div");
                        mark.className = `time-marker ${m === 30 ? "half-hour" : ""}`;
                        mark.style.top = `${o}px`;
                        const lab = document.createElement("div");
                        lab.className = "time-label";
                        lab.textContent = `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
                        mark.append(lab);
                        markers.append(mark);
                    }
                    D.grid.append(markers);
                    render();
                    updateCurrentTimeLine();
                }
                // Calculate portions of this counted task covered by newer counted tasks. Overlap
                // ranges are merged first so the same minute is never subtracted twice.
                function mergedOverlapMinutes(task) {
                    //  if (task.isETC) return 0;
                    const start=task.startMinutes,end=start+task.hours*60,
                        ranges=tasks.filter(o=>o!==task&&o.stackOrder>task.stackOrder)
                        .map(o=>[Math.max(start,o.startMinutes),Math.min(end,o.startMinutes+o.hours*60)])
                        .filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
                    if(!ranges.length)return 0;
                    let total=0,[a,b]=ranges[0];
                    for(let i=1;i<ranges.length;i++){const [c,d]=ranges[i];if(c<=b)b=Math.max(b,d);else{total+=b-a;a=c;b=d;}}
                    return total+b-a;
                }
                // Reuse overlap calculations for totals, task labels, and Sheet Out.
                function overlapMinutesByTask() {
                    return new Map(tasks.map(task => [task, mergedOverlapMinutes(task)]));
                }
                // Assign temporary visual lanes to simultaneously active tasks. Lanes are staggered
                // horizontally; this affects presentation, not stored task times.
                function buildOverlapLayouts() {
                    const layouts=new Map(),active=[];
                    tasks.forEach(task=>{for(let i=active.length-1;i>=0;i--)if(active[i].end<=task.startMinutes)active.splice(i,1);
                        const used=new Set(active.map(x=>x.lane));let lane=0;while(used.has(lane))lane++;
                        layouts.set(task,{lane,count:active.length+1,offset:Math.min(lane,4)*7});
                        active.push({end:task.startMinutes+task.hours*60,lane});});return layouts;
                }
                // Central renderer: normalize state, calculate totals/overlaps, then rebuild every
                // task block and attach its edit/delete/color/resize interactions.
                function render() {
                    TimelineController.closeMenu();
                    D.grid.querySelectorAll(".task-block").forEach((x) => x.remove());
                    normalize();
                    colorize();
                    const overlapLayouts=buildOverlapLayouts();
                    const overlaps=overlapMinutesByTask();
                    const blocks=document.createDocumentFragment();
                    const countedMinutes=tasks.reduce((sum,t)=>t.isETC?sum:sum+Math.max(0,t.hours*60-overlaps.get(t)),0);
                    const etcMinutes=tasks.reduce((sum,t)=>sum+(t.isETC?t.hours*60:0),0);
                    D.totalCounted.textContent=fmt(countedMinutes/60);
                    D.totalETC.textContent=fmt(etcMinutes/60);
                    tasks.forEach((t, index) => {
                        const block = document.createElement("div");
                        block.className = `task-block${t.hours <= 0.5 ? " compact" : ""}${t.isETC ? " etc" : ""}`; block.tabIndex=0; block.setAttribute("role","group"); block.setAttribute("aria-label",`${t.name||"Untitled Segment"}, ${fmt(t.hours)}${t.isETC?", excluded from total":""}`);
                        if (t.isNew) block.classList.add("is-entering");
                        block.style.top = `${t.startMinutes}px`;
                        block.style.height = `${t.hours * 60}px`;
                        block.style.background = t.isETC ? "#fff" : t.color;
                        if (!t.isETC) block.style.borderColor = categoryForTask(t)?.border || categoryForTask(t)?.color || "#315f8d";
                        const overlapMinutes = overlaps.get(t),
                            layout = overlapLayouts.get(t)||{lane:0,count:1,offset:0};
                        block.dataset.overlapLane = String(layout.lane);
                        block.dataset.overlapOffset = String(layout.offset);
                        block.dataset.startMinutes = String(t.startMinutes);
                        block.dataset.durationMinutes = String(t.hours * 60);
                        block.dataset.stackOrder = String(t.stackOrder);
                        if (layout.count > 1) {
                            block.classList.add("has-overlap");
                            block.style.left = layout.offset ? `${layout.offset}%` : "0";
                            block.style.right = "0";
                            block.style.zIndex = String(12 + layout.lane);
                        }
                        let title;
                        if (t.editing) {
                            title = document.createElement("input");
                            title.className = "task-input";
                            title.value = t.name || "";
                            title.placeholder = "Enter task comment...";
                            let done = false;
                            const finish = (cancel) => {
                                if (done) return;
                                done = true;
                                if (cancel && t.isNew) tasks.splice(index, 1);
                                else {
                                    t.name = cancel
                                        ? t.original ||
                                          t.name ||
                                          "Untitled Segment"
                                        : title.value.trim() ||
                                          "Untitled Segment";
                                    delete t.editing;
                                    delete t.isNew;
                                    delete t.original;
                                }
                                render();
                                save();
                            };
                            title.onmousedown = (e) => e.stopPropagation();
                            title.onclick = (e) => e.stopPropagation();
                            title.onkeydown = (e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    finish(false);
                                } else if (e.key === "Escape") {
                                    e.preventDefault();
                                    finish(true);
                                }
                            };
                            title.onblur = () => finish(false);
                            requestAnimationFrame(() => title.focus());
                        } else {
                            title = document.createElement("div");
                            title.className = "task-title";
                            title.title = `${t.name}${t.isETC ? " - ETC, not counted" : ""}`;
                            const span = document.createElement("span");
                            span.className = "task-title-text";
                            span.textContent = t.name;
                            title.append(span);
                            requestAnimationFrame(() => {
                                const x = span.scrollWidth - title.clientWidth;
                                if (x > 1) {
                                    title.classList.add("overflowing");
                                    title.style.setProperty(
                                        "--distance",
                                        `${-(x + 12)}px`,
                                    );
                                    title.style.setProperty(
                                        "--duration",
                                        `${Math.max(3, x / 28 + 2)}s`,
                                    );
                                }
                            });
                        }
                        const dur = document.createElement("div");
                        dur.className = "task-duration";
                        const effectiveHours = Math.max(0, t.hours - overlapMinutes / 60);
                        dur.textContent = fmt(effectiveHours);
                        if (overlapMinutes > 0) block.title = `${fmt(effectiveHours)} counted after newer overlap`;
                        const del = document.createElement("button");
                        del.className = "icon-btn delete";
                        del.textContent = "x";
                        del.onclick = (e) => {
                            e.stopPropagation();
                            captureState("delete entry"); tasks.splice(index, 1);
                            render();
                            save();
                        };
                        const etcBtn = document.createElement("button");
                        etcBtn.className = "icon-btn edit";
                        etcBtn.textContent = "E";
                        etcBtn.title = t.isETC
                            ? "Restore counted entry"
                            : "Mark as ETC (not counted)";
                        etcBtn.setAttribute("aria-label", etcBtn.title);
                        etcBtn.onclick = (e) => {
                            e.stopPropagation();
                            t.isETC = !t.isETC;
                            render();
                            save();
                        };
                        const timelineBtn = document.createElement("button");
                        timelineBtn.type = "button";
                        timelineBtn.className = `icon-btn timeline-link-btn${t.timelineId ? " is-linked" : ""}${t.timelineCompleted ? " is-completed" : ""}${TimelineController.isLinkSource(t) ? " is-link-source" : ""}`;
                        timelineBtn.title = "Timeline actions";
                        timelineBtn.setAttribute("aria-label", timelineBtn.title);
                        timelineBtn.setAttribute("aria-pressed", String(TimelineController.isLinkSource(t)));
                        timelineBtn.setAttribute("aria-haspopup", "menu");
                        timelineBtn.setAttribute("aria-expanded", "false");
                        timelineBtn.innerHTML = '<svg viewBox="0 0 448 512" aria-hidden="true"><!-- Font Awesome Free 6.7.2 by Fonticons, Inc. (CC BY 4.0): https://fontawesome.com/license/free --><path d="M80 104a24 24 0 1 0 0-48 24 24 0 1 0 0 48zm80-24c0 32.8-19.7 61-48 73.3l0 87.8c18.8-10.9 40.7-17.1 64-17.1l96 0c35.3 0 64-28.7 64-64l0-6.7C307.7 141 288 112.8 288 80c0-44.2 35.8-80 80-80s80 35.8 80 80c0 32.8-19.7 61-48 73.3l0 6.7c0 70.7-57.3 128-128 128l-96 0c-35.3 0-64 28.7-64 64l0 6.7c28.3 12.3 48 40.5 48 73.3c0 44.2-35.8 80-80 80s-80-35.8-80-80c0-32.8 19.7-61 48-73.3l0-6.7 0-198.7C19.7 141 0 112.8 0 80C0 35.8 35.8 0 80 0s80 35.8 80 80zm232 0a24 24 0 1 0 -48 0 24 24 0 1 0 48 0zM80 456a24 24 0 1 0 0-48 24 24 0 1 0 0 48z"></path></svg>';
                        timelineBtn.addEventListener("click", (event) => {
                            event.stopPropagation();
                            TimelineController.toggleMenu(timelineBtn, t);
                        });
                        // Category dropdown replaces the former color-cycle control. Each category maps to one palette color.
                        const colorBtn=document.createElement("select"); colorBtn.className="task-category-select"; colorBtn.title="Entry category"; colorBtn.setAttribute("aria-label","Entry category");
                        categories.forEach((category)=>{const option=new Option(`█ ${category.name}`,category.id);option.style.color=category.color;colorBtn.add(option);});
                        colorBtn.value=categoryForTask(t)?.id||"";
                        colorBtn.onpointerdown=colorBtn.onclick=(e)=>e.stopPropagation();
                        colorBtn.onchange=(e)=>{e.stopPropagation();captureState("change entry category");t.categoryId=colorBtn.value;const c=categoryForTask(t);t.color=c?.gradient||c?.color;render();save();};
                        block.onpointerdown = (e) => {
                            if (e.button !== 0 || e.detail > 1 || e.target.closest("input,button,.handle")) return;
                            overlapDragCandidate = { clientX: e.clientX, clientY: e.clientY };
                            e.stopPropagation();
                        };
                        block.ondblclick = (e) => {
                            overlapDragCandidate = null;
                            if (ghost) { ghost.remove(); ghost = null; }
                            drawing = false;
                            drawingAllowOverlap = false;
                            if (e.target.closest("input,button,.handle"))
                                return;
                            e.preventDefault();
                            t.original = t.name;
                            t.editing = true;
                            render();
                        };
                        const makeHandle = (mode) => {
                            const h = document.createElement("div");
                            h.className = `handle ${mode}`;
                            h.onpointerdown = (e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                const end = t.startMinutes + t.hours * 60;
                                resize = {
                                    mode,
                                    t,
                                    block,
                                    dur,
                                    y: e.clientY,
                                    origStart: t.startMinutes,
                                    origEnd: end,
                                    origMinutes: t.hours * 60,
                                    // Resizing may cross other entries; only the day bounds
                                    // and the 30-minute minimum constrain the operation.
                                    minStart: 0,
                                    maxStart: end - 30,
                                    maxMinutes:
                                        (dayEnd - dayStart) * 60 -
                                        t.startMinutes,
                                };
                                block.classList.add("resizing");
                            };
                            return h;
                        };
                        block.addEventListener("keydown",event=>{if(event.target.matches("input,button"))return;const total=Math.round((dayEnd-dayStart)*60);if(event.key==="Enter"||event.key==="F2"){event.preventDefault();t.original=t.name;t.editing=true;render()}else if(event.key==="Delete"||event.key==="Backspace"){event.preventDefault();captureState("delete entry");tasks.splice(index,1);render();save()}else if(["ArrowUp","ArrowDown"].includes(event.key)){event.preventDefault();captureState(event.shiftKey?"resize entry":"move entry");const d=event.key==="ArrowUp"?-30:30;if(event.shiftKey)t.hours=Math.max(.5,Math.min((total-t.startMinutes)/60,t.hours+d/60));else t.startMinutes=Math.max(0,Math.min(total-t.hours*60,t.startMinutes+d));render();save()}});
                        block.append(
                            title,
                            dur,
                            timelineBtn,
                            del,
                            etcBtn,
                            ...(t.isETC ? [] : [colorBtn]),
                            makeHandle("start"),
                            makeHandle("end"),
                        );
                        blocks.append(block);
                    });
                    D.grid.append(blocks);
                }
                // Begin drawing a normal non-overlapping task when pressing empty timeline space.
                D.grid.onpointerdown = (e) => {
                    if (e.target.closest(".task-block")) return;
                    drawing = true;
                    drawingAllowOverlap = false;
                    const r = D.grid.getBoundingClientRect();
                    drawY = snap(Math.max(0, e.clientY - r.top));
                    ghost = document.createElement("div");
                    ghost.className = "ghost";
                    ghost.style.top = `${drawY}px`;
                    ghost.style.height = "0";
                    D.grid.append(ghost);
                };
                // Remove the special z-index promotion used to make stacked tasks reachable.
                const clearPointerPromotion = () => {
                    D.grid.querySelector(".task-block.pointer-promoted")?.classList.remove("pointer-promoted");
                };

                // Perform manual hit-testing for staggered overlapping cards and promote the top
                // candidate under the pointer so its controls remain clickable.
                const updateOverlapPointerTarget = (clientX, clientY) => {
                    if (drawing || resize) {
                        clearPointerPromotion();
                        return;
                    }
                    const gridRect = D.grid.getBoundingClientRect();
                    if (
                        clientX < gridRect.left ||
                        clientX > gridRect.right ||
                        clientY < gridRect.top ||
                        clientY > gridRect.bottom
                    ) {
                        clearPointerPromotion();
                        return;
                    }

                    const gridWidth = gridRect.width;
                    const candidates = [...D.grid.querySelectorAll(".task-block")]
                        .filter((block) => {
                            const top = gridRect.top + Number(block.dataset.startMinutes || 0);
                            const bottom = top + Number(block.dataset.durationMinutes || 0);
                            const offset = Number(block.dataset.overlapOffset || 0);
                            const left = gridRect.left + gridWidth * offset / 100;
                            const right = gridRect.right;
                            return clientY >= top && clientY <= bottom && clientX >= left && clientX <= right;
                        })
                        .sort((a, b) =>
                            Number(b.dataset.overlapLane || 0) - Number(a.dataset.overlapLane || 0) ||
                            Number(b.dataset.stackOrder || 0) - Number(a.dataset.stackOrder || 0),
                        );

                    const promoted = candidates[0] || null;
                    D.grid.querySelectorAll(".task-block.pointer-promoted").forEach((block) => {
                        if (block !== promoted) block.classList.remove("pointer-promoted");
                    });
                    promoted?.classList.add("pointer-promoted");
                };

                D.grid.addEventListener("mouseleave", clearPointerPromotion);

                // Global mousemove drives three modes: overlap-drag creation, handle resizing,
                // and ordinary ghost-preview drawing. Only one mode is active at a time.
                const handleDocumentMouseMove = (e) => {
                    updateOverlapPointerTarget(e.clientX, e.clientY);
                    if (overlapDragCandidate && !drawing) {
                        const dx = e.clientX - overlapDragCandidate.clientX,
                            dy = e.clientY - overlapDragCandidate.clientY;
                        if (Math.hypot(dx, dy) >= 6) {
                            const r = D.grid.getBoundingClientRect();
                            drawing = true;
                            drawingAllowOverlap = true;
                            drawY = snap(Math.max(0, Math.min(overlapDragCandidate.clientY - r.top, r.height)));
                            ghost = document.createElement("div");
                            ghost.className = "ghost overlap-ghost";
                            ghost.style.top = `${drawY}px`;
                            ghost.style.height = "0";
                            D.grid.append(ghost);
                            overlapDragCandidate = null;
                        }
                    }
                    if (resize) {
                        const delta = snap(e.clientY - resize.y);
                        if (resize.mode === "start") {
                            const ns = Math.max(
                                    resize.minStart,
                                    Math.min(
                                        resize.maxStart,
                                        resize.origStart + delta,
                                    ),
                                ),
                                mins = resize.origEnd - ns;
                            resize.t.startMinutes = ns;
                            resize.t.hours = mins / 60;
                            resize.block.style.top = `${ns}px`;
                            resize.block.style.height = `${mins}px`;
                        } else {
                            const mins = Math.max(
                                30,
                                Math.min(
                                    resize.maxMinutes,
                                    snap(resize.origMinutes + delta),
                                ),
                            );
                            resize.t.hours = mins / 60;
                            resize.block.style.height = `${mins}px`;
                        }
                        resize.dur.textContent = fmt(resize.t.hours);
                        return;
                    }
                    if (!drawing || !ghost) return;
                    const r = D.grid.getBoundingClientRect(),
                        y = Math.max(0, Math.min(e.clientY - r.top, r.height));
                    ghost.style.height = `${Math.max(0, y - drawY)}px`;
                };
                document.addEventListener("pointermove", handleDocumentMouseMove);
                // Finish a click/resize/draw operation. New tasks require at least 30 minutes and,
                // unless overlap mode was deliberately started, may not intersect existing tasks.
                const handleDocumentMouseUp = (e) => {
                    if (overlapDragCandidate && !drawing) {
                        overlapDragCandidate = null;
                        return;
                    }
                    if (resize) {
                        resize.block.classList.remove("resizing");
                        resize = null;
                        render();
                        save();
                        return;
                    }
                    if (!drawing) return;
                    drawing = false;
                    const allowOverlap = drawingAllowOverlap;
                    drawingAllowOverlap = false;
                    const r = D.grid.getBoundingClientRect(),
                        end = Math.max(
                            0,
                            Math.min(e.clientY - r.top, r.height),
                        );
                    ghost?.remove();
                    const mins = snap(end - drawY);
                    if (
                        mins >= 30 &&
                        (allowOverlap ||
                            !tasks.some(
                                (t) =>
                                    drawY < t.startMinutes + t.hours * 60 &&
                                    drawY + mins > t.startMinutes,
                            )) &&
                        drawY + mins <= r.height
                    ) {
                        tasks.push({
                            name: "",
                            hours: mins / 60,
                            startMinutes: drawY,
                            stackOrder: tasks.reduce((m,t)=>Math.max(m,Number.isFinite(+t.stackOrder)?+t.stackOrder+1:0),0),
                            colorIndex: colorIndex++ % Math.max(1,categories.length),
                            categoryId: categories[(colorIndex-1+categories.length)%Math.max(1,categories.length)]?.id,
                            editing: true,
                            isNew: true,
                        });
                        render();
                    } else render();
                };
                document.addEventListener("pointerup", handleDocumentMouseUp); document.addEventListener("pointercancel", handleDocumentMouseUp);
                let dayTransitioning = false;
                // Resolve when CSS animation ends, with a timeout fallback for disabled/interrupted animation.
                const waitForAnimation = (element, timeout) =>
                    new Promise((resolve) => {
                        let done = false;
                        const finish = () => {
                            if (done) return;
                            done = true;
                            resolve();
                        };
                        element.addEventListener("animationend", finish, { once: true });
                        setTimeout(finish, timeout);
                    });

                // Save the old day, animate it out, load/render the target date, then animate it in.
                async function showDay(dateKey, direction) {
                    if (dayTransitioning || dateKey === selectedDate) return;
                    dayTransitioning = true;
                    // Finish the current notes edit before the selected date changes.
                    clearTimeout(notesSaveTimer);
                    notesSaveTimer = null;
                    notes = NotesController.toMarkdown(D.notesEditor.innerHTML);
                    save();
                    const exit = direction > 0 ? "day-exit-left" : "day-exit-right";
                    const enter = direction > 0 ? "day-enter-left" : "day-enter-right";
                    D.app.classList.add(exit);
                    await waitForAnimation(D.app, 260);
                    D.app.classList.remove(exit);
                    applyDay(dateKey);
                    dirty = pendingDays.size > 0;
                    grid();
                    D.status.textContent = `Viewing ${selectedDate}`;
                    D.app.classList.add(enter);
                    await waitForAnimation(D.app, 500);
                    D.app.classList.remove(enter);
                    dayTransitioning = false;
                }

                // Move by calendar days using local Date arithmetic, avoiding string/UTC pitfalls.
                function moveDay(delta) {
                    const [year, month, day] = selectedDate.split("-").map(Number);
                    const next = new Date(year, month - 1, day);
                    next.setDate(next.getDate() + delta);
                    showDay(localDateKey(next), delta);
                }
                D.prevDay.onclick = () => moveDay(-1);
                D.nextDay.onclick = () => moveDay(1);
                D.workDate.onchange = () => {
                    if (!D.workDate.value) {
                        D.workDate.value = selectedDate;
                        return;
                    }
                    const target=D.workDate.value,direction=target>selectedDate?1:-1;D.workDate.value=selectedDate;showDay(target,direction);
                };

                function normalizeDailyTasks(value){const clean=(items,done)=>(Array.isArray(items)?items:[]).filter(x=>x&&typeof x.text==="string"&&x.text.trim()).map(x=>({id:typeof x.id==="string"?x.id:crypto.randomUUID(),text:x.text.trim().slice(0,180),penaltyBusinessDays:Number.isFinite(+x.penaltyBusinessDays)?Math.max(0,Math.floor(+x.penaltyBusinessDays)):0,moveHistory:Array.isArray(x.moveHistory)?x.moveHistory.filter(m=>m&&typeof m.from==="string"&&typeof m.to==="string").map(m=>({from:m.from,to:m.to,businessDays:Number.isFinite(+m.businessDays)?Math.max(0,Math.floor(+m.businessDays)):0,movedAt:typeof m.movedAt==="string"?m.movedAt:""})):[],...(done?{completedAt:typeof x.completedAt==="string"?x.completedAt:new Date().toISOString()}:{} )}));return{active:clean(value?.active,false),completed:clean(value?.completed,true)}}
                  function businessDaysBetween(fromKey,toKey){const from=new Date(fromKey+"T12:00:00"),to=new Date(toKey+"T12:00:00");if(!Number.isFinite(from.getTime())||!Number.isFinite(to.getTime())||to<=from)return 0;let count=0;for(const d=new Date(from);d<to;){d.setDate(d.getDate()+1);const day=d.getDay();if(day!==0&&day!==6)count++;}return count}
                  function nextBusinessDate(dateKey){const d=new Date(dateKey+"T12:00:00");do{d.setDate(d.getDate()+1)}while(d.getDay()===0||d.getDay()===6);return localDateKey(d)}
                  function commitDailyTaskMove(item,target){if(!target||target===selectedDate){renderDailyTasks();return}captureState("move daily task");const penalty=businessDaysBetween(selectedDate,target);dailyTasks.active=dailyTasks.active.filter(x=>x.id!==item.id);const targetDay=structuredClone(pendingDays.get(target)||history[target]||{dayStart:8,dayEnd:17,tasks:[],colorIndex:0,notes:"",dailyTasks:{active:[],completed:[]}});targetDay.dailyTasks=normalizeDailyTasks(targetDay.dailyTasks);targetDay.dailyTasks.active.push({...item,penaltyBusinessDays:(item.penaltyBusinessDays||0)+penalty,moveHistory:[...(item.moveHistory||[]),{from:selectedDate,to:target,businessDays:penalty,movedAt:new Date().toISOString()}]});pendingDays.set(target,targetDay);renderDailyTasks();save();showHint(`Moved task to ${target}. Penalty: ${(item.penaltyBusinessDays||0)+penalty} business day(s).`)}
                  function moveDailyTask(item,display){const picker=document.createElement("input");picker.type="date";picker.className="daily-task-move-date date-picker";picker.value=nextBusinessDate(selectedDate);picker.min=selectedDate;picker.setAttribute("aria-label",`Move ${item.text} to date`);let applied=false;const finish=()=>{if(applied)return;applied=true;commitDailyTaskMove(item,picker.value)};picker.onchange=finish;picker.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();applied=true;renderDailyTasks()}else if(e.key==="Enter"){e.preventDefault();finish()}};picker.onblur=()=>setTimeout(()=>{if(!applied&&document.activeElement!==picker){applied=true;renderDailyTasks()}},120);display.replaceWith(picker);picker.focus();try{picker.showPicker()}catch{}}
                                  function renderDailyTasks(){if(!D.dailyTaskList)return;D.dailyTaskList.replaceChildren();D.completedTaskList.replaceChildren();const empty=t=>{const n=document.createElement("div");n.className="daily-task-empty";n.textContent=t;return n},rowFor=(item,done)=>{const row=document.createElement("div");row.className="daily-task-row";const check=document.createElement("input");check.type="checkbox";check.className="daily-task-check";check.checked=done;check.setAttribute("aria-label",done?`Restore ${item.text}`:`Complete ${item.text}`);check.onchange=()=>{captureState(done?"restore daily task":"complete daily task");if(done){dailyTasks.completed=dailyTasks.completed.filter(x=>x.id!==item.id);dailyTasks.active.push({id:item.id,text:item.text})}else{dailyTasks.active=dailyTasks.active.filter(x=>x.id!==item.id);dailyTasks.completed.unshift({id:item.id,text:item.text,completedAt:new Date().toISOString()})}renderDailyTasks();save()};const display=document.createElement("div");display.className="daily-task-text-display";display.tabIndex=done?-1:0;const penalty=item.penaltyBusinessDays||0;display.title=`Put-off penalty: ${penalty} business day${penalty===1?"":"s"}`;display.setAttribute("aria-label",`${item.text}. Put-off penalty: ${penalty} business day${penalty===1?"":"s"}`);const inner=document.createElement("span");inner.className="daily-task-text-inner";inner.textContent=item.text;display.append(inner);requestAnimationFrame(()=>{const x=inner.scrollWidth-display.clientWidth;if(x>1){display.classList.add("overflowing");display.style.setProperty("--distance",`${-(x+12)}px`);display.style.setProperty("--duration",`${Math.max(3,x/28+2)}s`)}});if(!done)display.ondblclick=()=>{const input=document.createElement("input");input.type="text";input.className="daily-task-text";input.maxLength=180;input.value=item.text;let finished=false;const finish=cancel=>{if(finished)return;finished=true;const v=input.value.trim();if(!cancel&&v&&v!==item.text){captureState("edit daily task");item.text=v.slice(0,180);save()}renderDailyTasks()};input.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();finish(false)}else if(e.key==="Escape"){e.preventDefault();finish(true)}};input.onblur=()=>finish(false);display.replaceWith(input);input.focus();input.select()};const move=document.createElement("button");move.type="button";move.className="daily-task-action daily-task-move";move.textContent="→";move.title="Move task to another date";move.setAttribute("aria-label",`Move ${item.text} to another date`);move.onclick=()=>moveDailyTask(item,display);const del=document.createElement("button");del.type="button";del.className="daily-task-action daily-task-delete";del.textContent="x";del.setAttribute("aria-label",`Delete ${item.text}`);del.onclick=()=>{captureState("delete daily task");const list=done?dailyTasks.completed:dailyTasks.active,i=list.findIndex(x=>x.id===item.id);if(i>=0)list.splice(i,1);renderDailyTasks();save()};row.append(check,display,...(done?[]:[move]),del);return row};dailyTasks.active.length?dailyTasks.active.forEach(x=>D.dailyTaskList.append(rowFor(x,false))):D.dailyTaskList.append(empty("No active tasks for this day."));dailyTasks.completed.length?dailyTasks.completed.forEach(x=>D.completedTaskList.append(rowFor(x,true))):D.completedTaskList.append(empty("No completed tasks for this day."));D.dailyTaskCount.textContent=`(${dailyTasks.active.length})`;D.completedTaskCount.textContent=`(${dailyTasks.completed.length})`;D.completedClear.disabled=!dailyTasks.completed.length}
function selectDailyTab(name,focus=false){const n=name==="notes";D.notesTab.setAttribute("aria-selected",String(n));D.tasksTab.setAttribute("aria-selected",String(!n));D.notesTab.tabIndex=n?0:-1;D.tasksTab.tabIndex=n?-1:0;D.notesView.hidden=!n;D.tasksView.hidden=n;if(focus)(n?D.notesTab:D.tasksTab).focus()}
                D.notesTab.onclick=()=>selectDailyTab("notes");D.tasksTab.onclick=()=>selectDailyTab("tasks");[D.notesTab,D.tasksTab].forEach(tab=>tab.onkeydown=e=>{if(!["ArrowLeft","ArrowRight"].includes(e.key))return;e.preventDefault();selectDailyTab(tab===D.notesTab?"tasks":"notes",true)});D.dailyTaskForm.onsubmit=e=>{e.preventDefault();const text=D.dailyTaskInput.value.trim();if(!text)return;captureState("add daily task");dailyTasks.active.push({id:crypto.randomUUID(),text:text.slice(0,180)});D.dailyTaskInput.value="";renderDailyTasks();save();D.dailyTaskInput.focus()};D.completedDrawerHandle.onclick=()=>{const open=D.completedDrawer.classList.toggle("is-open");D.completedDrawerHandle.setAttribute("aria-expanded",String(open))};D.completedClear.onclick=()=>{if(!dailyTasks.completed.length||!confirm(`Clear ${dailyTasks.completed.length} completed task(s) for ${selectedDate}?`))return;captureState("clear completed tasks");dailyTasks.completed=[];renderDailyTasks();save()};selectDailyTab("notes");
                // Debounce typing saves by 250ms; blur forces an immediate final save.
                let notesSaveTimer = null;
                D.notesEditor.addEventListener("input", (event) => {
                    NotesController.applyMarkdownShortcut(D.notesEditor, event);
                    notes = NotesController.toMarkdown(D.notesEditor.innerHTML); dirty=true;
                    clearTimeout(notesSaveTimer);
                    const editedDate = selectedDate;
                    notesSaveTimer = setTimeout(() => {
                        notesSaveTimer = null;
                        if (editedDate === selectedDate) save();
                    }, 250);
                });
                D.notesEditor.addEventListener("blur", () => {
                    notes = NotesController.toMarkdown(D.notesEditor.innerHTML);
                    clearTimeout(notesSaveTimer);
                    notesSaveTimer = null;
                    save();
                });
                // AlarmController owns alarm editor state, positioning, recurrence, alert checks,
                // focus restoration, and alarm-specific keyboard/outside-click behavior.
                const AlarmController = (() => {
                    let lastFocused = null;

                    // Shared open/close helper that also manages aria-hidden and focus restoration.
                    const setModalOpen = (modal, open) => {
                        modal.classList.toggle("is-open", open);
                        modal.setAttribute("aria-hidden", String(!open));
                        if (open) {
                            lastFocused = document.activeElement;
                            requestAnimationFrame(() => modal.querySelector("input, button")?.focus());
                        } else if (lastFocused instanceof HTMLElement) {
                            lastFocused.focus();
                        }
                    };

                    // Suggest the next five-minute boundary, always at least one minute ahead.
                    const nextRoundedTime = () => {
                        const date = new Date();
                        date.setMinutes(Math.ceil((date.getMinutes() + 1) / 5) * 5, 0, 0);
                        return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
                    };

                    const WEEKDAYS = [
                        { value: 1, short: "M", name: "Monday" },
                        { value: 2, short: "T", name: "Tuesday" },
                        { value: 3, short: "W", name: "Wednesday" },
                        { value: 4, short: "T", name: "Thursday" },
                        { value: 5, short: "F", name: "Friday" },
                        { value: 6, short: "S", name: "Saturday" },
                        { value: 0, short: "S", name: "Sunday" },
                    ];

                    // Rebuild alarm editor rows from alarmDraft. Inputs mutate the draft only;
                    // permanent alarms are replaced when saveEditor() runs.
                    const renderRows = () => {
                        D.alarmsList.replaceChildren();
                        alarmDraft
                            .sort((a, b) => a.time.localeCompare(b.time))
                            .forEach((item) => {
                                const row = document.createElement("div");
                                row.className = "alarm-row";

                                const time = document.createElement("input");
                                time.type = "time";
                                time.step = "60";
                                time.value = item.time;
                                time.setAttribute("aria-label", "Alarm time");
                                time.addEventListener("input", () => { item.time = time.value; });

                                const weekdays = document.createElement("div");
                                weekdays.className = "weekday-picker";
                                weekdays.setAttribute("role", "group");
                                weekdays.setAttribute("aria-label", `Repeat days for ${item.label || "alarm"}`);
                                WEEKDAYS.forEach((day) => {
                                    const option = document.createElement("label");
                                    option.className = "weekday-toggle";
                                    option.title = day.name;
                                    const checkbox = document.createElement("input");
                                    checkbox.type = "checkbox";
                                    checkbox.checked = item.repeatDays.includes(day.value);
                                    checkbox.setAttribute("aria-label", day.name);
                                    checkbox.addEventListener("change", () => {
                                        item.repeatDays = checkbox.checked
                                            ? [...new Set([...item.repeatDays, day.value])]
                                            : item.repeatDays.filter((value) => value !== day.value);
                                        hint.textContent = item.repeatDays.length
                                            ? "Repeats on selected days"
                                            : `Only ${item.createdDate}`;
                                    });
                                    const chip = document.createElement("span");
                                    chip.className = "weekday-chip";
                                    chip.textContent = day.short;
                                    option.append(checkbox, chip);
                                    weekdays.append(option);
                                });

                                const label = document.createElement("input");
                                label.type = "text";
                                label.maxLength = 80;
                                label.value = item.label;
                                label.placeholder = "Alarm name";
                                label.setAttribute("aria-label", "Alarm name");
                                label.addEventListener("input", () => { item.label = label.value; });

                                const remove = document.createElement("button");
                                remove.type = "button";
                                remove.className = "alarm-delete";
                                remove.textContent = "−";
                                remove.title = "Remove alarm";
                                remove.setAttribute("aria-label", `Remove ${item.label || "alarm"}`);
                                remove.addEventListener("click", () => {
                                    alarmDraft = alarmDraft.filter((draft) => draft.id !== item.id);
                                    renderRows();
                                });

                                const hint = document.createElement("div");
                                hint.className = "alarm-repeat-hint";
                                hint.textContent = item.repeatDays.length
                                    ? "Repeats on selected days"
                                    : `Only ${item.createdDate}`;

                                row.append(weekdays, time, label, remove, hint);
                                D.alarmsList.append(row);
                            });
                    };

                    // Anchor the popover below the Alarms button while clamping it to the viewport.
                    const positionEditor = () => {
                        const button = D.alarmsButton.getBoundingClientRect();
                        const width = D.alarmsModal.offsetWidth || Math.min(620, window.innerWidth - 20);
                        const left = Math.max(10, Math.min(window.innerWidth - width - 10, button.right - width));
                        D.alarmsModal.style.left = `${left}px`;
                        D.alarmsModal.style.top = `${button.bottom + 9}px`;
                        const arrowRight = Math.max(18, Math.min(width - 28, left + width - (button.left + button.width / 2) - 10));
                        D.alarmsModal.style.setProperty("--arrow-right", `${arrowRight}px`);
                    };

                    // Deep-enough clone alarms into an editable draft, render, open, and position it.
                    const openEditor = () => {
                        captureState("edit alarms");
                        alarmDraft = alarms.map((item) => ({
                            ...item,
                            createdDate: item.createdDate || selectedDate,
                            repeatDays: Array.isArray(item.repeatDays) ? [...item.repeatDays] : [],
                        }));
                        renderRows();
                        setModalOpen(D.alarmsModal, true);
                        positionEditor();
                    };

                    const toggleEditor = () => {
                        if (D.alarmsModal.classList.contains("is-open")) {
                            saveEditor();
                        } else {
                            openEditor();
                        }
                    };

                    const closeEditor = () => setModalOpen(D.alarmsModal, false);

                    // Keep alarms with valid HH:MM times, supply default names, sort, persist,
                    // and reset the per-session fired-alarm set.
                    const saveEditor = () => {
                        alarms = alarmDraft
                            .filter((item) => /^\d{2}:\d{2}$/.test(item.time))
                            .map((item) => ({ ...item, label: item.label.trim() || "Alarm" }))
                            .sort((a, b) => a.time.localeCompare(b.time));
                        alertedAlarms = new Set();
                        closeEditor();
                        save();
                        checkAlerts();
                    };

                    const addAlarm = () => {
                        const item = {
                            id: crypto.randomUUID(),
                            time: nextRoundedTime(),
                            label: "Alarm",
                            createdDate: selectedDate,
                            repeatDays: [],
                        };
                        alarmDraft.push(item);
                        renderRows();
                        requestAnimationFrame(() => D.alarmsList.lastElementChild?.querySelector('input[type="text"]')?.select());
                    };

                    const showAlert = (item) => {
                        const [hours, minutes] = item.time.split(":").map(Number);
                        const displayTime = new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                        });
                        D.alarmAlertMessage.replaceChildren();
                        D.alarmAlertMessage.append(document.createTextNode(item.label || "Alarm"));
                        const time = document.createElement("span");
                        time.className = "alarm-alert-time";
                        time.textContent = displayTime;
                        D.alarmAlertMessage.append(time);
                        setModalOpen(D.alarmAlertModal, true);
                    };

                    // Once per check, find an alarm matching the current local minute and either
                    // today's weekday recurrence or its one-time creation date.
                    const checkAlerts = () => {
                        const now = new Date();
                        if (D.alarmAlertModal.classList.contains("is-open")) return;
                        const current = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
                        const today = localDateKey(now);
                        const weekday = now.getDay();
                        const candidates = alarms.map((entry) => ({
                            ...entry,
                            repeatDays: Array.isArray(entry.repeatDays) ? entry.repeatDays : [],
                        }));
                        const item = candidates.find((entry) => {
                            const repeatsToday = entry.repeatDays.includes(weekday);
                            const isCreationDayOnly = !entry.repeatDays.length && entry.createdDate === today;
                            return entry.time === current
                                && (repeatsToday || isCreationDayOnly)
                                && !alertedAlarms.has(entry.id);
                        });
                        if (!item) return;
                        alertedAlarms.add(item.id);
                        showAlert(item);
                    };

                    D.alarmsButton.addEventListener("click", toggleEditor);
                    D.alarmAdd.addEventListener("click", addAlarm);
                    D.alarmAlertOK.addEventListener("click", () => {
                        setModalOpen(D.alarmAlertModal, false);
                        checkAlerts();
                    });
                    document.addEventListener("pointerdown", (event) => {
                        if (!D.alarmsModal.classList.contains("is-open")) return;
                        if (D.alarmsModal.contains(event.target) || D.alarmsButton.contains(event.target)) return;
                        saveEditor();
                    });
                    window.addEventListener("resize", () => {
                        if (D.alarmsModal.classList.contains("is-open")) positionEditor();
                    });

                    return { checkAlerts };
                })();

                                  // Change the visible day without deleting unaffected entries. Entries are stored
                  // as offsets from Day Start, so retained entries are shifted to keep absolute times.
                  function boundaries() {
                      const a=parseFloat(D.start.value), b=parseFloat(D.end.value);
                      if(a>=b){alert("Day end must be after day start.");D.start.value=dayStart;D.end.value=dayEnd;return;}
                      const oldStartMinutes=Math.round(dayStart*60), newStartMinutes=Math.round(a*60), newEndMinutes=Math.round(b*60);
                      const affected=tasks.filter(t=>{const absStart=oldStartMinutes+t.startMinutes,absEnd=absStart+t.hours*60;return absStart<newStartMinutes||absEnd>newEndMinutes;});
                      if(affected.length&&!confirm(`The new day bounds remove time from ${affected.length} entr${affected.length===1?"y":"ies"}. Time outside the new bounds will be removed. Continue?`)){D.start.value=dayStart;D.end.value=dayEnd;return;}
                      captureState("change day bounds");
                      tasks=tasks.map(t=>{const absStart=oldStartMinutes+t.startMinutes,absEnd=absStart+t.hours*60;const keptStart=Math.max(absStart,newStartMinutes),keptEnd=Math.min(absEnd,newEndMinutes);if(keptEnd-keptStart<30)return null;return{...t,startMinutes:keptStart-newStartMinutes,hours:(keptEnd-keptStart)/60};}).filter(Boolean);
                      dayStart=a;dayEnd=b;grid();save();
                  }
D.start.onchange = boundaries;
                D.end.onchange = boundaries;
                // File menu open/close state, outside-click dismissal, and Up/Down keyboard cycling.
                const FileMenuController = (() => {
                    const setOpen = (open) => {
                        D.fileMenuPopover.classList.toggle("is-open", open);
                        D.fileMenuPopover.setAttribute("aria-hidden", String(!open));
                        D.fileMenuButton.setAttribute("aria-expanded", String(open));
                        if (open) {
                            TimelineMenuController.close();
                            HelpMenuController.close();
                            requestAnimationFrame(() => D.newHistory.focus());
                        }
                    };
                    const toggle = () => setOpen(!D.fileMenuPopover.classList.contains("is-open"));
                    D.fileMenuButton.addEventListener("click", toggle);
                    document.addEventListener("pointerdown", (event) => {
                        if (!D.fileMenuPopover.classList.contains("is-open")) return;
                        if (!D.fileMenu.contains(event.target)) setOpen(false);
                    });
                    D.fileMenu.addEventListener("keydown", (event) => {
                        const items = [D.newHistory, D.saveHistory, D.exp, D.imp, D.sheetOutButton, D.preferencesButton];
                        const index = items.indexOf(document.activeElement);
                        if (event.key === "Escape") {
                            setOpen(false);
                            D.fileMenuButton.focus();
                        } else if (event.key === "ArrowDown") {
                            event.preventDefault();
                            items[(index + 1 + items.length) % items.length].focus();
                        } else if (event.key === "ArrowUp") {
                            event.preventDefault();
                            items[(index - 1 + items.length) % items.length].focus();
                        }
                    });
                    return { close: () => setOpen(false) };
                })();

                const EditMenuController=(()=>{const setOpen=open=>{D.editMenuPopover.classList.toggle("is-open",open);D.editMenuPopover.setAttribute("aria-hidden",String(!open));D.editMenuButton.setAttribute("aria-expanded",String(open));if(open){FileMenuController.close();TimelineMenuController.close();requestAnimationFrame(()=>{const target=D.undo.disabled?D.redo:D.undo;if(!target.disabled)target.focus()})}};D.editMenuButton.addEventListener("click",()=>setOpen(!D.editMenuPopover.classList.contains("is-open")));document.addEventListener("pointerdown",e=>{if(D.editMenuPopover.classList.contains("is-open")&&!D.editMenu.contains(e.target))setOpen(false)});D.editMenu.addEventListener("keydown",e=>{const items=[D.undo,D.redo].filter(x=>!x.disabled),i=items.indexOf(document.activeElement);if(e.key==="Escape"){setOpen(false);D.editMenuButton.focus()}else if(e.key==="ArrowDown"&&items.length){e.preventDefault();items[(i+1+items.length)%items.length].focus()}else if(e.key==="ArrowUp"&&items.length){e.preventDefault();items[(i-1+items.length)%items.length].focus()}});return{close:()=>setOpen(false)}})();

                const TimelineMenuController = (() => {
                    const setOpen = (open) => {
                        D.timelineMenuPopover.classList.toggle("is-open", open);
                        D.timelineMenuPopover.setAttribute("aria-hidden", String(!open));
                        D.timelineMenuButton.setAttribute("aria-expanded", String(open));
                        if (open) {
                            FileMenuController.close();
                            EditMenuController.close();
                            HelpMenuController.close();
                            requestAnimationFrame(() => D.openTimelinesButton.focus());
                        }
                    };
                    D.timelineMenuButton.addEventListener("click", () =>
                        setOpen(!D.timelineMenuPopover.classList.contains("is-open")),
                    );
                    D.openTimelinesButton.addEventListener("click", () => {
                        setOpen(false);
                        TimelineController.openAll();
                    });
                    document.addEventListener("pointerdown", (event) => {
                        if (D.timelineMenuPopover.classList.contains("is-open") && !D.timelineMenu.contains(event.target)) {
                            setOpen(false);
                        }
                    });
                    D.timelineMenu.addEventListener("keydown", (event) => {
                        if (event.key === "Escape") {
                            setOpen(false);
                            D.timelineMenuButton.focus();
                        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                            event.preventDefault();
                            D.openTimelinesButton.focus();
                        }
                    });
                    return { close: () => setOpen(false) };
                })();

                // Help menu behavior mirrors File and closes File when Help is opened.
                const HelpMenuController = (() => {
                    const setOpen = (open) => {
                        D.helpMenuPopover.classList.toggle("is-open", open);
                        D.helpMenuPopover.setAttribute("aria-hidden", String(!open));
                        D.helpMenuButton.setAttribute("aria-expanded", String(open));
                        if (open) {
                            FileMenuController.close();
                            TimelineMenuController.close();
                            requestAnimationFrame(() => D.helpButton.focus());
                        }
                    };
                    D.helpMenuButton.addEventListener("click", () =>
                        setOpen(!D.helpMenuPopover.classList.contains("is-open")),
                    );
                    document.addEventListener("pointerdown", (event) => {
                        if (D.helpMenuPopover.classList.contains("is-open") && !D.helpMenu.contains(event.target)) {
                            setOpen(false);
                        }
                    });
                    D.helpMenu.addEventListener("keydown", (event) => {
                        const items = [D.helpButton, D.changelogButton, D.feedbackButton];
                        const index = items.indexOf(document.activeElement);
                        if (event.key === "Escape") {
                            setOpen(false);
                            D.helpMenuButton.focus();
                        } else if (event.key === "ArrowDown") {
                            event.preventDefault();
                            items[(index + 1 + items.length) % items.length].focus();
                        } else if (event.key === "ArrowUp") {
                            event.preventDefault();
                            items[(index - 1 + items.length) % items.length].focus();
                        }
                    });
                    return { close: () => setOpen(false) };
                })();

                // Load the documentation as Markdown and use each H1 as a selectable section.
                const DocumentationController = (() => {
                    const escapeHTML = (text) => text.replace(/[&<>"']/g, (character) => ({
                        "&": "&amp;",
                        "<": "&lt;",
                        ">": "&gt;",
                        '"': "&quot;",
                        "'": "&#39;",
                    })[character]);
                    const renderInline = (text) => escapeHTML(text)
                        .replace(/`([^`]+)`/g, "<kbd>$1</kbd>")
                        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
                        .replace(/\*([^*]+)\*/g, "<em>$1</em>");
                    const renderMarkdown = (markdown, mode) => {
                        const output = [];
                        let paragraph = [], listItems = [], listType = null, hasLead = false;
                        const flushParagraph = () => {
                            if (!paragraph.length) return;
                            const lead = hasLead ? "" : ' class="docs-lead"';
                            output.push(`<p${lead}>${paragraph.map(renderInline).join(" ")}</p>`);
                            paragraph = [];
                            hasLead = true;
                        };
                        const flushList = () => {
                            if (!listItems.length) return;
                            const className = mode === "changelog" ? ' class="change-list"' : "";
                            output.push(`<${listType}${className}>${listItems.map((item) => `<li>${renderInline(item)}</li>`).join("")}</${listType}>`);
                            listItems = [];
                            listType = null;
                        };
                        const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
                        for (let index = 0; index < lines.length; index += 1) {
                            const line = lines[index].trim();
                            if (!line) {
                                flushParagraph();
                                flushList();
                                continue;
                            }
                            const heading = /^(##|###)\s+(.+)$/.exec(line);
                            if (heading) {
                                flushParagraph();
                                flushList();
                                const level = heading[1].length;
                                output.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
                                continue;
                            }
                            if (line.startsWith("> ")) {
                                flushParagraph();
                                flushList();
                                const quote = [];
                                while (index < lines.length && lines[index].trim().startsWith("> ")) {
                                    quote.push(renderInline(lines[index].trim().slice(2)));
                                    index += 1;
                                }
                                index -= 1;
                                output.push(`<div class="docs-callout">${quote.join("<br>")}</div>`);
                                continue;
                            }
                            const item = /^(?:[-*+]\s+|\d+[.)]\s+)(.+)$/.exec(line);
                            if (item) {
                                flushParagraph();
                                const nextType = /^\d/.test(line) ? "ol" : "ul";
                                if (listType && listType !== nextType) flushList();
                                listType = nextType;
                                listItems.push(item[1]);
                                continue;
                            }
                            flushList();
                            paragraph.push(line);
                        }
                        flushParagraph();
                        flushList();
                        return output.join("");
                    };
                    const parseSections = (markdown, mode) => {
                        const sections = [];
                        let current = null;
                        for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
                            const heading = /^#\s+(.+?)\s*$/.exec(line);
                            if (heading) {
                                current = { title: heading[1], lines: [] };
                                sections.push(current);
                            } else if (current) {
                                current.lines.push(line);
                            } else if (line.trim()) {
                                throw new Error("Documentation must begin with an H1 heading.");
                            }
                        }
                        if (!sections.length) throw new Error("Documentation contains no H1 sections.");
                        return sections.map((section, index) => {
                            const slug = section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
                            return { id: `${slug || "section"}-${index}`, title: section.title, html: renderMarkdown(section.lines.join("\n"), mode) };
                        });
                    };
                    const sectionCache = new Map();
                    const loadSections = async (mode) => {
                        if (sectionCache.has(mode)) return sectionCache.get(mode);
                        const response = await fetch(`./resources/docs/${mode}.md`);
                        if (!response.ok) throw new Error(`Could not load ${mode} documentation (${response.status}).`);
                        const sections = parseSections(await response.text(), mode);
                        sectionCache.set(mode, sections);
                        return sections;
                    };

                    let previousFocus = null;
                    let activeSections = [];
                    let requestId = 0;

                    const selectSection = (id, focusContent = true) => {
                        const section = activeSections.find((entry) => entry.id === id);
                        if (!section) return;
                        D.docsSidebar.querySelectorAll(".docs-nav-button").forEach((button) => {
                            const selected = button.dataset.section === section.id;
                            button.classList.toggle("is-selected", selected);
                            button.setAttribute("aria-selected", String(selected));
                            button.tabIndex = selected ? 0 : -1;
                        });
                        D.docsContent.innerHTML = section.html;
                        D.docsContent.setAttribute("aria-labelledby", `docs-tab-${section.id}`);
                        D.docsContent.scrollTop = 0;
                        if (focusContent) D.docsContent.focus({ preventScroll: true });
                    };

                    const renderSidebar = (mode) => {
                        D.docsSidebar.replaceChildren();
                        D.docsSidebar.setAttribute("aria-label", mode === "changelog" ? "Changelog versions" : "Help topics");
                        activeSections.forEach((section) => {
                            const button = document.createElement("button");
                            button.type = "button";
                            button.className = "docs-nav-button";
                            button.id = `docs-tab-${section.id}`;
                            button.dataset.section = section.id;
                            button.setAttribute("role", "tab");
                            button.setAttribute("aria-selected", "false");
                            button.setAttribute("aria-controls", "docs-content");
                            button.tabIndex = -1;
                            button.textContent = section.title;
                            button.addEventListener("click", () => selectSection(section.id, false));
                            D.docsSidebar.append(button);
                        });
                    };

                    const open = async (mode) => {
                        const currentRequest = ++requestId;
                        D.docsTitle.textContent = mode === "changelog" ? "TimeSheetX Changelog" : "TimeSheetX Help";
                        previousFocus = document.activeElement;
                        HelpMenuController.close();
                        FileMenuController.close();
                        D.docsSidebar.replaceChildren();
                        D.docsContent.textContent = "Loading documentation...";
                        D.docsModal.classList.add("is-open");
                        D.docsModal.setAttribute("aria-hidden", "false");
                        try {
                            activeSections = await loadSections(mode);
                            if (currentRequest !== requestId) return;
                            renderSidebar(mode);
                            selectSection(activeSections[0].id);
                        } catch (error) {
                            if (currentRequest !== requestId) return;
                            console.error("Documentation could not be loaded.", error);
                            D.docsContent.textContent = "Documentation could not be loaded. Please try again.";
                        }
                    };

                    const close = () => {
                        requestId += 1;
                        D.docsModal.classList.remove("is-open");
                        D.docsModal.setAttribute("aria-hidden", "true");
                        if (previousFocus instanceof HTMLElement) previousFocus.focus();
                    };

                    D.helpButton.addEventListener("click", () => open("help"));
                    D.changelogButton.addEventListener("click", () => open("changelog"));
                    D.docsClose.addEventListener("click", close);
                    D.docsSidebar.addEventListener("keydown", (event) => {
                        const tabs = [...D.docsSidebar.querySelectorAll('[role="tab"]')];
                        if (!tabs.length) return;
                        const index = tabs.indexOf(document.activeElement);
                        let nextIndex;
                        if (event.key === "ArrowDown" || event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
                        else if (event.key === "ArrowUp" || event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
                        else if (event.key === "Home") nextIndex = 0;
                        else if (event.key === "End") nextIndex = tabs.length - 1;
                        else return;
                        event.preventDefault();
                        tabs[nextIndex].focus();
                        selectSection(tabs[nextIndex].dataset.section, false);
                    });
                    D.docsModal.addEventListener("pointerdown", (event) => {
                        if (event.target === D.docsModal) close();
                    });
                    document.addEventListener("keydown", (event) => {
                        if (event.key === "Escape" && D.docsModal.classList.contains("is-open")) {
                            event.preventDefault();
                            close();
                        }
                    });

                    return { open, close };
                })();

                // Sheet Out converts the selected date into copyable task/time rows and separates ETC work.
                const SheetOutController = (() => {
                    let previousFocus = null;
                    const displayDate = () => {
                        const [year, month, day] = selectedDate.split("-").map(Number);
                        return new Date(year, month - 1, day).toLocaleDateString([], { weekday: "long", year: "numeric", month: "long", day: "numeric" });
                    };
                    const copyText = async (value, cell) => {
                        let copied = false;
                        try {
                            await navigator.clipboard.writeText(value);
                            copied = true;
                        } catch {
                            const box = document.createElement("textarea");
                            box.value = value;
                            box.setAttribute("readonly", "");
                            box.style.position = "fixed";
                            box.style.opacity = "0";
                            document.body.append(box);
                            box.select();
                            copied = document.execCommand("copy");
                            box.remove();
                        }
                        if (!copied) { showHint("Clipboard access was blocked by the browser."); return; }
                        cell.classList.add("is-copied");
                        const original = cell.textContent;
                        cell.textContent = "Copied";
                        setTimeout(() => { cell.textContent = original; cell.classList.remove("is-copied"); }, 700);
                    };
                    const makeSection = (title, entries, isETC = false) => {
                        const section = document.createElement("section");
                        section.className = `sheet-out-section${isETC ? " sheet-out-etc" : ""}`;
                        const heading = document.createElement("h3");
                        heading.className = "sheet-out-section-title";
                        const label = document.createElement("span");
                        label.textContent = title;
                        if (isETC) {
                            const badge = document.createElement("span");
                            badge.className = "sheet-out-etc-badge";
                            badge.textContent = "ETC";
                            label.append(badge);
                        }
                        const total = document.createElement("span");
                        total.className = "sheet-out-section-total";
                        total.textContent = fmt(entries.reduce((sum, item) => sum + item.hours, 0));
                        heading.append(label, total);
                        const table = document.createElement("div");
                        table.className = "sheet-out-table";
                        const header = document.createElement("div");
                        header.className = "sheet-out-header";
                        header.innerHTML = "<span>Task</span><span>Time</span>";
                        table.append(header);
                        if (!entries.length) {
                            const empty = document.createElement("div");
                            empty.className = "sheet-out-empty";
                            empty.textContent = `No ${isETC ? "ETC " : ""}entries for this date.`;
                            table.append(empty);
                        } else {
                            entries.forEach((entry) => {
                                const row = document.createElement("div");
                                row.className = "sheet-out-row";
                                const task = document.createElement("button");
                                task.type = "button";
                                task.className = "sheet-out-cell sheet-out-task";
                                task.textContent = entry.name || "Untitled Segment";
                                task.title = "Copy task";
                                task.addEventListener("click", () => copyText(task.textContent, task));
                                const time = document.createElement("button");
                                time.type = "button";
                                time.className = "sheet-out-cell sheet-out-time";
                                time.textContent = fmt(entry.hours);
                                time.title = "Copy time";
                                time.addEventListener("click", () => copyText(time.textContent, time));
                                row.append(task, time);
                                table.append(row);
                            });
                        }
                        section.append(heading, table);
                        return section;
                    };
                    const renderSheet = () => {
                        normalize();
                        const ordered = [...tasks].sort((a, b) => a.startMinutes - b.startMinutes || a.stackOrder - b.stackOrder);
                        const overlaps=overlapMinutesByTask();
                        const counted = ordered.filter((item) => !item.isETC).map((item) => ({ ...item, hours: Math.max(0, item.hours - overlaps.get(item) / 60) }));
                        const etc = ordered.filter((item) => item.isETC);
                        D.sheetOutDate.textContent = displayDate();
                        D.sheetOutContent.replaceChildren(makeSection("Counted entries", counted), makeSection("Excluded entries", etc, true));
                    };
                    const setOpen = (open) => {
                        D.sheetOutModal.classList.toggle("is-open", open);
                        D.sheetOutModal.setAttribute("aria-hidden", String(!open));
                        if (open) {
                            previousFocus = document.activeElement;
                            FileMenuController.close();
                            renderSheet();
                            requestAnimationFrame(() => D.sheetOutContent.querySelector(".sheet-out-cell")?.focus() || D.sheetOutClose.focus());
                        } else if (previousFocus instanceof HTMLElement) previousFocus.focus();
                    };
                    D.sheetOutButton.addEventListener("click", () => setOpen(true));
                    D.sheetOutClose.addEventListener("click", () => setOpen(false));
                    D.sheetOutModal.addEventListener("pointerdown", (event) => { if (event.target === D.sheetOutModal) setOpen(false); });
                    document.addEventListener("keydown", (event) => {
                        if (event.key === "Escape" && D.sheetOutModal.classList.contains("is-open")) { event.preventDefault(); setOpen(false); }
                    });
                    return { close: () => setOpen(false) };
                })();
                // Load and edit user-defined categories. Existing v1 names migrate into the five defaults.
                const normalizeHex=(value,fallback="#287bd2")=>/^#[0-9a-f]{6}$/i.test(value||"")?value:fallback;
                const loadCategories=()=>{try{const saved=JSON.parse(localStorage.getItem(CATEGORY_KEY));if(Array.isArray(saved)&&saved.length){categories=saved.filter(x=>x&&typeof x==="object").map((x,i)=>({id:typeof x.id==="string"?x.id:crypto.randomUUID(),name:typeof x.name==="string"&&x.name.trim()?x.name.trim().slice(0,40):`Category ${i+1}`,color:normalizeHex(x.color,DEFAULT_CATEGORIES[i%DEFAULT_CATEGORIES.length].color),gradient:null,border:normalizeHex(x.color,DEFAULT_CATEGORIES[i%DEFAULT_CATEGORIES.length].color)}));return;}const legacy=JSON.parse(localStorage.getItem(LEGACY_CATEGORY_KEY));if(Array.isArray(legacy))categories=DEFAULT_CATEGORIES.map((x,i)=>({...x,name:typeof legacy[i]==="string"&&legacy[i].trim()?legacy[i].trim().slice(0,40):x.name}));}catch{categories=DEFAULT_CATEGORIES.map(x=>({...x}));}};
                // Store only stable category fields. Task categoryId values refer to these IDs.
                const categoryBackup=()=>categories.map(({id,name,color})=>({id,name,color}));
                const storeCategories=()=>localStorage.setItem(CATEGORY_KEY,JSON.stringify(categoryBackup()));
                // Old backups have no categories. Reject invalid new category data before changing history.
                const categoriesFromBackup=(items)=>{
                    if(!Array.isArray(items)||!items.length)throw Error("Backup categories must be a nonempty list.");
                    const ids=new Set();
                    return items.map((item)=>{
                        if(!item||typeof item.id!=="string"||!item.id.trim()||ids.has(item.id)||typeof item.name!=="string"||!item.name.trim()||item.name.length>40||typeof item.color!=="string"||!/^#[0-9a-f]{6}$/i.test(item.color))throw Error("Backup contains an invalid category.");
                        ids.add(item.id);
                        const original=DEFAULT_CATEGORIES.find(x=>x.id===item.id&&x.color.toLowerCase()===item.color.toLowerCase());
                        return {id:item.id,name:item.name,color:item.color,gradient:original?.gradient||null,border:original?.border||item.color};
                    });
                };
                const renderCategoryPreferences=()=>{D.categoryList.replaceChildren();categories.forEach((category,i)=>{const row=document.createElement("div");row.className="category-row";const swatch=document.createElement("span");swatch.className="category-swatch";swatch.style.background=category.gradient||category.color;const color=document.createElement("input");color.className="category-color";color.type="color";color.value=category.color;color.setAttribute("aria-label",`Color for ${category.name}`);color.addEventListener("input",()=>{category.color=color.value;category.gradient=null;category.border=color.value;swatch.style.background=color.value;storeCategories();render();});const input=document.createElement("input");input.className="category-name";input.type="text";input.maxLength=40;input.value=category.name;input.setAttribute("aria-label",`Category ${i+1} name`);input.addEventListener("change",()=>{category.name=input.value.trim()||`Category ${i+1}`;input.value=category.name;storeCategories();render();});const del=document.createElement("button");del.type="button";del.className="category-delete";del.textContent="×";del.title="Remove category";del.disabled=categories.length<=1;del.addEventListener("click",()=>{if(categories.length<=1)return;const replacement=categories.find((_,j)=>j!==i);tasks.forEach(t=>{if(t.categoryId===category.id)t.categoryId=replacement.id;});Object.values(history).forEach(day=>{if(Array.isArray(day?.tasks))day.tasks.forEach(t=>{if(t.categoryId===category.id)t.categoryId=replacement.id;});});categories.splice(i,1);refreshCategoryIndex();storeCategories();renderCategoryPreferences();render();save();});row.append(swatch,color,input,del);D.categoryList.append(row);});const add=document.createElement("button");add.type="button";add.className="category-add";add.textContent="+ Add category...";add.addEventListener("click",()=>{const category={id:crypto.randomUUID(),name:`Category ${categories.length+1}`,color:"#287bd2",gradient:null,border:"#287bd2"};categories.push(category);refreshCategoryIndex();storeCategories();renderCategoryPreferences();requestAnimationFrame(()=>D.categoryList.querySelector(".category-row:last-of-type .category-name")?.select());});D.categoryList.append(add);};
                loadCategories(); refreshCategoryIndex(); renderCategoryPreferences();
                // Preferences modal behavior and focus restoration. Settings themselves are wired below.
                const PreferencesController = (() => {
                    let previousFocus = null;
                    const setOpen = (open) => {
                        D.preferencesModal.classList.toggle("is-open", open);
                        D.preferencesModal.setAttribute("aria-hidden", String(!open));
                        if (open) {
                            previousFocus = document.activeElement;
                            FileMenuController.close();
                            requestAnimationFrame(() => D.themeToggle.focus());
                        } else if (previousFocus instanceof HTMLElement) {
                            previousFocus.focus();
                        }
                    };
                    D.preferencesButton.addEventListener("click", () => setOpen(true));
                    D.preferencesClose.addEventListener("click", () => setOpen(false));
                    D.preferencesModal.addEventListener("pointerdown", (event) => {
                        if (event.target === D.preferencesModal) setOpen(false);
                    });
                    document.addEventListener("keydown", (event) => {
                        if (event.key === "Escape" && D.preferencesModal.classList.contains("is-open")) {
                            event.preventDefault();
                            setOpen(false);
                        }
                    });
                    return { close: () => setOpen(false) };
                })();

                const NewHistoryController = (() => { let previousFocus=null; const setOpen=(open)=>{D.newHistoryModal.classList.toggle("is-open",open);D.newHistoryModal.setAttribute("aria-hidden",String(!open));if(open){previousFocus=document.activeElement;FileMenuController.close();requestAnimationFrame(()=>D.newHistoryCancel.focus());}else if(previousFocus instanceof HTMLElement)previousFocus.focus();}; const create=()=>{try{localStorage.setItem(KEY,JSON.stringify({version:10,history:{},alarms:[],feedback}));}catch(error){console.error(error);showHint("New history could not be saved. Export a backup and check browser storage.",9000);return;}try{localStorage.removeItem(LEGACY_KEY);localStorage.removeItem(GLOBAL_ALARMS_KEY);}catch(error){console.error(error);}clearTimeout(notesSaveTimer);notesSaveTimer=null;history={};pendingDays.clear();dirty=false;alarms=[];alarmDraft=[];alertedAlarms=new Set();undoStack=[];redoStack=[];updateHistoryMenus();applyDay(localDateKey());grid();D.status.textContent="New history created";D.status.className="status";setOpen(false);};D.newHistory.addEventListener("click",()=>setOpen(true));D.newHistoryCancel.addEventListener("click",()=>setOpen(false));D.newHistoryConfirm.addEventListener("click",create);D.newHistoryModal.addEventListener("pointerdown",e=>{if(e.target===D.newHistoryModal)setOpen(false);});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&D.newHistoryModal.classList.contains("is-open")){e.preventDefault();setOpen(false);}});return{close:()=>setOpen(false)};})();
                D.imp.onclick = () => {
                    FileMenuController.close();
                    D.file.value = "";
                    D.file.click();
                };
                // Import a TimeSheetX JSON backup, replacing current history after confirmation.
                D.file.onchange = async () => {
                    try {
                        const file = D.file.files[0];
                        if (!file) return;
                        const data = JSON.parse(
                            (await file.text()).replace(/^\uFEFF/, ""),
                        );
                        if (
                            !data ||
                            !data.history ||
                            typeof data.history !== "object"
                        )
                            throw Error(
                                "This is not a TimeSheetX history backup.",
                            );
                        const importedCategories=Object.hasOwn(data,"categories")
                            ? categoriesFromBackup(data.categories) : null;
                        if (
                            Object.keys(history).length &&
                            !confirm(
                                "Opening this backup replaces the entire saved history. Continue?",
                            )
                        )
                            return;
                        const importedAlarms = Array.isArray(data.alarms)
                            ? data.alarms.map((item) => normalizeAlarm(item)).filter(Boolean) : [];
                        // Keep live state unchanged until the backup is written. Categories
                        // use a separate preference key, so restore it if history fails.
                        const previousCategories = importedCategories ? localStorage.getItem(CATEGORY_KEY) : null;
                        if (importedCategories) {
                            localStorage.setItem(CATEGORY_KEY, JSON.stringify(importedCategories.map(({id,name,color}) => ({id,name,color}))));
                        }
                        try {
                            localStorage.setItem(KEY, JSON.stringify({version:10,history:data.history,alarms:importedAlarms,feedback}));
                        } catch (error) {
                            if (importedCategories) {
                                try {
                                    if (previousCategories === null) localStorage.removeItem(CATEGORY_KEY);
                                    else localStorage.setItem(CATEGORY_KEY, previousCategories);
                                } catch (rollbackError) { console.error(rollbackError); }
                            }
                            throw error;
                        }
                        captureState("import history");
                        clearTimeout(notesSaveTimer);
                        notesSaveTimer = null;
                        history = data.history;
                        pendingDays.clear();
                        dirty = false;
                        alarms = importedAlarms;
                        if(importedCategories){categories=importedCategories;refreshCategoryIndex();renderCategoryPreferences();}
                        applyDay(
                            history[selectedDate]
                                ? selectedDate
                                : localDateKey(),
                        );
                        grid();
                        D.status.textContent = `Opened ${Object.keys(history).length} day(s)`;
                    } catch (err) {
                        alert(`Backup open failed: ${err.message}`);
                    }
                };
                // Export preset calendar periods or an inclusive custom date range.
                const ExportController = (() => {
                    const modal=$("export-modal"), from=$("export-from"), to=$("export-to"), slider=$("export-period"),
                        preset=$("export-preset-mode"), custom=$("export-custom-mode"), download=$("export-download"),
                        shell=document.querySelector(".page-shell"), labels=["WTD","Week","MTD","Month","QTD","Quarter","YTD","Year","All"],
                        buttons=[...modal.querySelectorAll("[data-period]")];
                    let first=0,last=0,previousFocus=null;
                    const dayNumber=key=>{
                        if(!/^\d{4}-\d{2}-\d{2}$/.test(key||""))return NaN;
                        const stamp=Date.parse(key+"T00:00:00Z");
                        return Number.isFinite(stamp)&&new Date(stamp).toISOString().slice(0,10)===key?stamp/86400000:NaN;
                    };
                    const dayKey=n=>new Date(n*86400000).toISOString().slice(0,10);
                    const workingHistory=()=>{
                        notes=NotesController.toMarkdown(D.notesEditor.innerHTML);
                        return {...history,...Object.fromEntries(pendingDays),[selectedDate]:snapshotDay()};
                    };
                    const presetRange=()=>{
                        const today=dayNumber(localDateKey()), date=new Date(today*86400000), year=date.getUTCFullYear(), month=date.getUTCMonth();
                        const stamp=(y,m,d)=>Date.UTC(y,m,d)/86400000;
                        const weekStart=today-(date.getUTCDay()+6)%7, quarter=Math.floor(month/3)*3;
                        const previousWeekStart=weekStart-7;
                        const previousMonthStart=stamp(year,month-1,1), previousMonthEnd=stamp(year,month,0);
                        const previousQuarterStart=stamp(year,quarter-3,1), previousQuarterEnd=stamp(year,quarter,0);
                        const previousYearStart=stamp(year-1,0,1), previousYearEnd=stamp(year-1,11,31);
                        return [[weekStart,today],[previousWeekStart,previousWeekStart+6],[stamp(year,month,1),today],
                            [previousMonthStart,previousMonthEnd],[stamp(year,quarter,1),today],
                            [previousQuarterStart,previousQuarterEnd],[stamp(year,0,1),today],
                            [previousYearStart,previousYearEnd],[first,last]][Number(slider.value)];
                    };
                    const range=()=>preset.checked?presetRange():[dayNumber(from.value),dayNumber(to.value)];
                    const selectedHistory=()=>{
                        const [start,end]=range();
                        return Object.fromEntries(Object.entries(workingHistory()).filter(([key])=>{
                            const n=dayNumber(key);return n>=start&&n<=end;
                        }).sort(([a],[b])=>a.localeCompare(b)));
                    };
                    const sync=()=>{
                        const isPreset=preset.checked;
                        slider.disabled=!isPreset;
                        $("export-presets").classList.toggle("is-disabled",!isPreset);
                        buttons.forEach((button,i)=>{button.disabled=!isPreset;button.setAttribute("aria-pressed",String(i===Number(slider.value)));});
                        slider.setAttribute("aria-valuetext",labels[Number(slider.value)]);
                        from.disabled=to.disabled=isPreset;
                        const [start,end]=range();
                        download.disabled=!Number.isFinite(start)||!Number.isFinite(end)||start>end||!Object.keys(selectedHistory()).length;
                    };
                    const close=()=>{
                        modal.classList.remove("is-open");modal.setAttribute("aria-hidden","true");modal.inert=true;shell.inert=false;
                        (previousFocus?.isConnected?previousFocus:D.fileMenuButton).focus();
                    };
                    D.exp.onclick=()=>{
                        const dates=Object.keys(workingHistory()).map(dayNumber).filter(Number.isFinite).sort((a,b)=>a-b);
                        first=dates[0];last=dates.at(-1);
                        if(!from.value||!to.value){from.value=dayKey(first);to.value=dayKey(last);}
                        previousFocus=D.fileMenuButton;FileMenuController.close();sync();
                        modal.inert=false;modal.classList.add("is-open");modal.setAttribute("aria-hidden","false");shell.inert=true;
                        (preset.checked?slider:from).focus();
                    };
                    slider.addEventListener("input",sync);
                    buttons.forEach(button=>button.onclick=()=>{slider.value=button.dataset.period;sync();});
                    [preset,custom].forEach(input=>input.addEventListener("change",sync));
                    [from,to].forEach(input=>input.addEventListener("input",sync));
                    $("export-close").onclick=$("export-cancel").onclick=close;
                    modal.addEventListener("pointerdown",event=>{if(event.target===modal)close();});
                    document.addEventListener("keydown",event=>{
                        if(!modal.classList.contains("is-open"))return;
                        if(event.key==="Escape"){event.preventDefault();event.stopImmediatePropagation();close();return;}
                        if(event.key==="Tab"){
                            const controls=[...modal.querySelectorAll("button,input")].filter(el=>!el.disabled && (el.type!=="radio"||el.checked));
                            const index=controls.indexOf(document.activeElement);
                            if(event.shiftKey&&index<=0){event.preventDefault();controls.at(-1).focus();}
                            else if(!event.shiftKey&&(index===controls.length-1||index<0)){event.preventDefault();controls[0].focus();}
                        }
                    },true);
                    download.onclick=()=>{
                        if(custom.checked&&(!from.reportValidity()||!to.reportValidity()))return;
                        const [start,end]=range();
                        if(!Number.isFinite(start)||!Number.isFinite(end)||start>end)return;
                        const backupHistory=selectedHistory();if(!Object.keys(backupHistory).length){sync();return;}
                        const payload=JSON.stringify({format:"TimeSheetX",version:9,alarms,categories:categoryBackup(),exportedAt:new Date().toISOString(),history:backupHistory},null,2);
                        const url=URL.createObjectURL(new Blob([payload],{type:"application/json"}));
                        const anchor=document.createElement("a");anchor.href=url;anchor.download=`timesheetx_history_${dayKey(start)}_to_${dayKey(end)}.json`;
                        document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
                        D.status.textContent=`Exported ${Object.keys(backupHistory).length} day(s): ${dayKey(start)} to ${dayKey(end)}`;close();
                    };
                    return {close};
                })();
                // Clear tasks for the selected day only; notes and alarms are intentionally retained.
                D.reset.onclick = () => {
                    if (confirm(`Clear all entries for ${selectedDate}?`)) {
                        captureState("clear day"); tasks = [];
                        colorIndex = 0;
                        save();
                        render();
                    }
                };
                
                D.saveHistory.addEventListener("click",()=>{FileMenuController.close();notes=NotesController.toMarkdown(D.notesEditor.innerHTML);save(true)});
                D.undo.addEventListener("click",()=>{undo();EditMenuController.close()});D.redo.addEventListener("click",()=>{redo();EditMenuController.close()});
                window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue=""}});

                // Theme preference is global to the application, not stored per day.
                const THEME_KEY = "timesheetx_theme";
                // Switch the root data-theme attribute used by all dark-mode CSS selectors and
                // synchronize the custom checkbox's visual/accessibility state.
                const applyTheme = (theme) => {
                    const dark = theme === "dark";
                    document.documentElement.dataset.theme = dark ? "dark" : "light";
                    D.themeToggle.checked = dark;
                    D.themeToggle.setAttribute("aria-checked", String(dark));
                };
                let savedTheme = localStorage.getItem(THEME_KEY);
                if (savedTheme !== "dark" && savedTheme !== "light") {
                    savedTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
                        ? "dark"
                        : "light";
                }
                applyTheme(savedTheme);
                D.themeToggle.onchange = () => {
                    const theme = D.themeToggle.checked ? "dark" : "light";
                    localStorage.setItem(THEME_KEY, theme);
                    applyTheme(theme);
                };
                const CONTRAST_KEY="timesheetx_high_contrast", AUTOSAVE_KEY="timesheetx_autosave";
                const applyContrast=(enabled)=>{document.documentElement.dataset.contrast=enabled?"high":"normal";D.contrastToggle.checked=enabled;D.contrastToggle.setAttribute("aria-checked",String(enabled));};
                applyContrast(localStorage.getItem(CONTRAST_KEY)==="true");
                D.contrastToggle.onchange=()=>{localStorage.setItem(CONTRAST_KEY,String(D.contrastToggle.checked));applyContrast(D.contrastToggle.checked);};
                const updateDefaultDayBounds = () => {
                    const start = Number(D.defaultDayStart.value),
                        end = Number(D.defaultDayEnd.value);
                    if (start >= end) {
                        D.defaultDayStart.value = defaultDayStart;
                        D.defaultDayEnd.value = defaultDayEnd;
                        showHint("Default day end must be after default day start.");
                        return;
                    }
                    try {
                        localStorage.setItem(DEFAULT_DAY_BOUNDS_KEY, JSON.stringify({ start, end }));
                    } catch (error) {
                        console.error(error);
                        D.defaultDayStart.value = defaultDayStart;
                        D.defaultDayEnd.value = defaultDayEnd;
                        showHint("Default day boundaries could not be saved in browser storage.");
                        return;
                    }
                    defaultDayStart = start;
                    defaultDayEnd = end;
                    const currentDay = pendingDays.get(selectedDate) || history[selectedDate];
                    if (
                        !currentDay ||
                        !Number.isFinite(+currentDay.dayStart) ||
                        !Number.isFinite(+currentDay.dayEnd)
                    ) {
                        dayStart = Number.isFinite(+currentDay?.dayStart) ? +currentDay.dayStart : start;
                        dayEnd = Number.isFinite(+currentDay?.dayEnd) ? +currentDay.dayEnd : end;
                        D.start.value = dayStart;
                        D.end.value = dayEnd;
                        grid();
                    }
                };
                D.defaultDayStart.onchange = updateDefaultDayBounds;
                D.defaultDayEnd.onchange = updateDefaultDayBounds;
                autosaveEnabled=localStorage.getItem(AUTOSAVE_KEY)!=="false";D.autosaveToggle.checked=autosaveEnabled;D.autosaveToggle.setAttribute("aria-checked",String(autosaveEnabled));
                D.autosaveToggle.onchange=()=>{autosaveEnabled=D.autosaveToggle.checked;D.autosaveToggle.setAttribute("aria-checked",String(autosaveEnabled));localStorage.setItem(AUTOSAVE_KEY,String(autosaveEnabled));if(autosaveEnabled)save(true);else D.status.textContent="Autosave off";};
                // Startup sequence: restore state, build the timeline, then start live indicators.
                load();
                grid();
                // Refresh both time-sensitive features together on timer, focus, and visibility return.
                const refreshLiveIndicators = () => {
                    updateCurrentTimeLine();
                    AlarmController.checkAlerts();
                };
                const currentTimeTimer = setInterval(refreshLiveIndicators, 15000);
                window.addEventListener("focus", refreshLiveIndicators);
                document.addEventListener("visibilitychange", () => {
                    if (!document.hidden) refreshLiveIndicators();
                });
                refreshLiveIndicators();
            });
