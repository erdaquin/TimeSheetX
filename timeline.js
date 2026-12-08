(() => {
    const HISTORY_KEY = "timesheetx_v6_history",
        CATEGORY_KEY = "timesheetx_categories_v2",
        DEFAULT_COLORS = ["#287bd2", "#7d4fc2", "#d43e4b", "#d56d1c", "#379451"],
        D = {
            title: document.getElementById("timeline-title"),
            status: document.getElementById("timeline-status"),
            count: document.getElementById("timeline-count"),
            close: document.getElementById("timeline-close"),
            viewport: document.getElementById("timeline-viewport"),
            list: document.getElementById("timeline-list"),
            graph: document.getElementById("timeline-graph"),
            connectors: document.getElementById("timeline-connectors"),
            nodes: document.getElementById("timeline-nodes"),
        },
        timelineId = decodeURIComponent(location.hash.slice(1)),
        isOpenTimelinesView = timelineId === "open-timelines";
    let entries = [], timelines = [], sourceId = null, pendingLink = false;

    const sortEntries = (a, b) => a.date.localeCompare(b.date) ||
        (Number(a.task.startMinutes) || 0) - (Number(b.task.startMinutes) || 0) ||
        (Number(a.task.stackOrder) || 0) - (Number(b.task.stackOrder) || 0);
    const formatDuration = (hours) => `${Number(hours || 0).toFixed(1)}hr`;
    const formatTime = (record) => {
        const total = Math.round(((Number(record.dayStart) || 8) * 60) + (Number(record.task.startMinutes) || 0));
        const hour = Math.floor(total / 60) % 24, minute = total % 60;
        return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
    };
    const setStatus = (message) => { D.status.textContent = message; };
    const sendToOpener = (message) => {
        if (!window.opener || window.opener.closed) return false;
        window.opener.postMessage({ ...message, timelineId }, "*");
        return true;
    };
    const renderOpenTimelines = () => {
        D.viewport.setAttribute("aria-label", "Open timelines");
        D.graph.hidden = true;
        D.list.hidden = false;
        D.title.value = "Open timelines";
        D.title.setAttribute("aria-label", "Open timelines");
        D.title.readOnly = true;
        D.list.replaceChildren();
        D.count.textContent = `${timelines.length} ${timelines.length === 1 ? "tree" : "trees"}`;
        if (!timelines.length) {
            const empty = document.createElement("div");
            empty.className = "timeline-list-empty";
            empty.textContent = "There are no unterminated trees.";
            D.list.append(empty);
            setStatus("Showing all open timelines.");
            return;
        }
        timelines.forEach((timeline) => {
            const card = document.createElement("article");
            card.className = "open-timeline-card";
            const name = document.createElement("input");
            name.type = "text";
            name.className = "open-timeline-name";
            name.maxLength = 80;
            name.value = timeline.name || "";
            name.placeholder = "Name this tree";
            name.setAttribute("aria-label", `Name for ${timeline.name || "untitled tree"}`);
            name.addEventListener("change", () => sendToOpener({
                type: "timesheetx:rename-timeline",
                targetTimelineId: timeline.id,
                name: name.value,
            }));
            name.addEventListener("keydown", (event) => {
                if (event.key === "Enter") name.blur();
            });
            const view = document.createElement("button");
            view.type = "button";
            view.className = "open-timeline-view";
            view.textContent = "View tree";
            view.setAttribute("aria-label", `View ${timeline.name || "untitled tree"}`);
            view.addEventListener("click", () => sendToOpener({
                type: "timesheetx:open-timeline",
                targetTimelineId: timeline.id,
            }));
            const summary = document.createElement("p");
            summary.className = "open-timeline-summary";
            summary.textContent = `${timeline.entryCount} ${timeline.entryCount === 1 ? "entry" : "entries"} · ${timeline.openBranches.length} open ${timeline.openBranches.length === 1 ? "branch" : "branches"}`;
            const branches = document.createElement("ul");
            branches.className = "open-timeline-branches";
            timeline.openBranches.forEach((branch) => {
                const item = document.createElement("li");
                item.textContent = `${branch.name} · ${branch.date}`;
                branches.append(item);
            });
            card.append(name, view, summary, branches);
            D.list.append(card);
        });
        setStatus("Showing all unterminated trees.");
    };
    const loadFromStorage = () => {
        const raw = localStorage.getItem(HISTORY_KEY);
        if (!raw) return false;
        try {
            const data = JSON.parse(raw);
            entries = Object.entries(data.history || {}).flatMap(([date, day]) =>
                Array.isArray(day?.tasks)
                    ? day.tasks.filter((task) => task?.timelineId === timelineId)
                        .map((task) => ({ date, dayStart: Number(day.dayStart) || 8, task }))
                    : [],
            ).sort(sortEntries);
            return entries.length > 0;
        } catch (error) {
            console.error(error);
            setStatus("The saved history could not be read.");
            return false;
        }
    };
    const calculateLayout = (byId, children) => {
        const centers = new Map(), depths = new Map();
        let nextRow = 0;
        const centerOf = (id, visiting = new Set()) => {
            if (centers.has(id)) return centers.get(id);
            if (visiting.has(id)) {
                const row = nextRow++;
                centers.set(id, row);
                return row;
            }
            const nextVisiting = new Set(visiting);
            nextVisiting.add(id);
            const childRows = (children.get(id) || []).map((child) => centerOf(child.task.id, nextVisiting));
            const row = childRows.length ? (Math.min(...childRows) + Math.max(...childRows)) / 2 : nextRow++;
            centers.set(id, row);
            return row;
        };
        const depthOf = (id, visiting = new Set()) => {
            if (depths.has(id)) return depths.get(id);
            if (visiting.has(id)) return 0;
            const nextVisiting = new Set(visiting);
            nextVisiting.add(id);
            const parents = (Array.isArray(byId.get(id)?.task.timelineParents) ? byId.get(id).task.timelineParents : [])
                .filter((parentId) => byId.has(parentId));
            const depth = parents.length ? 1 + Math.max(...parents.map((parentId) => depthOf(parentId, nextVisiting))) : 0;
            depths.set(id, depth);
            return depth;
        };
        const roots = entries.filter((entry) =>
            !(Array.isArray(entry.task.timelineParents) && entry.task.timelineParents.some((id) => byId.has(id))),
        );
        roots.forEach((entry) => {
            centerOf(entry.task.id);
            nextRow += 0.8;
        });
        entries.forEach((entry) => centerOf(entry.task.id));
        entries.forEach((entry) => depthOf(entry.task.id));
        return { centers, depths, height: Math.max(1, nextRow) };
    };
    const render = () => {
        D.viewport.setAttribute("aria-label", "Timeline graph");
        D.nodes.replaceChildren();
        D.connectors.replaceChildren();
        if (document.activeElement !== D.title) {
            D.title.value = entries.find((entry) => entry.task.timelineName)?.task.timelineName || "";
        }
        const byId = new Map(entries.filter((entry) => entry.task.id).map((entry) => [entry.task.id, entry]));
        if (!entries.length) {
            D.count.textContent = "0 entries";
            setStatus("No entries were found for this timeline.");
            return;
        }
        const children = new Map();
        entries.forEach((entry) => {
            const parentId = (Array.isArray(entry.task.timelineParents) ? entry.task.timelineParents : [])
                .find((id) => byId.has(id));
            if (!parentId) return;
            if (!children.has(parentId)) children.set(parentId, []);
            children.get(parentId).push(entry);
        });
        children.forEach((list) => list.sort(sortEntries));
        const { centers, depths, height } = calculateLayout(byId, children);
        const cardWidth = innerWidth <= 600 ? 260 : 300, cardHeight = 164,
            columnGap = 410, rowGap = 210, padding = 54,
            maxDepth = Math.max(0, ...depths.values()),
            graphWidth = padding * 2 + maxDepth * columnGap + cardWidth,
            graphHeight = padding * 2 + height * rowGap;
        D.graph.style.width = `${Math.max(graphWidth, D.graph.parentElement.clientWidth)}px`;
        D.graph.style.height = `${Math.max(graphHeight, D.graph.parentElement.clientHeight)}px`;
        D.connectors.setAttribute("width", String(graphWidth));
        D.connectors.setAttribute("height", String(graphHeight));
        D.connectors.setAttribute("viewBox", `0 0 ${graphWidth} ${graphHeight}`);
        const positions = new Map();
        entries.forEach((record) => {
            const task = record.task, id = task.id;
            const left = padding + (depths.get(id) || 0) * columnGap,
                centerY = padding + (centers.get(id) || 0) * rowGap + cardHeight / 2,
                top = centerY - cardHeight / 2;
            positions.set(id, { left, centerY });
            const node = document.createElement("article");
            node.className = `timeline-node${task.isETC ? " is-etc" : ""}${sourceId === id ? " is-selected-source" : ""}`;
            node.style.left = `${left}px`;
            node.style.top = `${top}px`;
            node.style.width = `${cardWidth}px`;
            node.setAttribute("aria-label", `${task.name || "Untitled Segment"}, ${formatDuration(task.hours)}${task.timelineCompleted ? ", branch completed" : ""}`);
            if (!task.isETC) {
                node.style.background = task.color || "#287bd2";
                let categories = [];
                try { categories = JSON.parse(localStorage.getItem(CATEGORY_KEY)) || []; }
                catch (error) { console.error(error); }
                const category = categories.find((item) => item.id === task.categoryId);
                node.style.borderColor = category?.color || DEFAULT_COLORS[Number(task.colorIndex) || 0] || "#315f8d";
            }
            const title = document.createElement("div");
            title.className = "timeline-node-title";
            title.textContent = task.name || "Untitled Segment";
            title.title = title.textContent;
            const duration = document.createElement("div");
            duration.className = "timeline-node-duration";
            duration.textContent = formatDuration(task.hours);
            const detail = document.createElement("div");
            detail.className = "timeline-node-detail";
            detail.textContent = `${record.date} · ${formatTime(record)}${task.isETC ? " · ETC" : ""}`;
            const parentNames = (Array.isArray(task.timelineParents) ? task.timelineParents : [])
                .map((id) => byId.get(id)?.task.name)
                .filter(Boolean);
            const parents = document.createElement("div");
            parents.className = "timeline-node-parents";
            parents.textContent = parentNames.length ? `Branches from: ${parentNames.join(", ")}` : "";
            const completion = document.createElement("div");
            completion.className = "timeline-node-status";
            completion.textContent = task.timelineCompleted ? "Completed" : "";
            const action = document.createElement("button");
            action.type = "button";
            action.className = "timeline-node-action";
            action.textContent = task.timelineCompleted && !pendingLink
                ? "Branch completed"
                : pendingLink
                ? sourceId === id ? "Cancel branch" : "Connect from selected entry"
                : "Branch from here";
            action.disabled = Boolean(task.timelineCompleted && !pendingLink);
            if (action.disabled) action.title = "Reopen this branch from the timesheet to add another branch";
            action.addEventListener("click", () => {
                if (pendingLink) {
                    if (sourceId === id) {
                        sourceId = null;
                        pendingLink = false;
                        setStatus("Branch selection canceled.");
                        render();
                        return;
                    }
                    if (!sendToOpener({ type: "timesheetx:link-entries", sourceId, targetId: id })) {
                        setStatus("Return to the TimeSheetX window to create this branch.");
                        return;
                    }
                    pendingLink = true;
                    setStatus("Creating branch...");
                    return;
                }
                sourceId = id;
                pendingLink = true;
                setStatus(`Select a destination for "${task.name || "Untitled Segment"}".`);
                render();
            });
            node.append(title, duration, detail, parents, completion, action);
            D.nodes.append(node);
        });
        entries.forEach((entry) => {
            const target = positions.get(entry.task.id);
            (Array.isArray(entry.task.timelineParents) ? entry.task.timelineParents : []).forEach((parentId) => {
                const parent = positions.get(parentId);
                if (!parent || !target) return;
                const x1 = parent.left + cardWidth, x2 = target.left,
                    middle = (x1 + x2) / 2;
                const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
                path.classList.add("timeline-connector");
                path.setAttribute("d", `M ${x1} ${parent.centerY} H ${middle} C ${middle} ${parent.centerY}, ${middle} ${target.centerY}, ${x2} ${target.centerY}`);
                D.connectors.append(path);
            });
        });
        D.count.textContent = `${entries.length} ${entries.length === 1 ? "entry" : "entries"}`;
        if (!pendingLink) setStatus("Click “Branch from here” on a source entry, then connect it to another entry.");
    };

    window.addEventListener("message", (event) => {
        if (event.source !== window.opener || !event.data || event.data.timelineId !== timelineId) return;
        if (event.data.type === "timesheetx:timeline-data") {
            entries = Array.isArray(event.data.entries) ? event.data.entries.sort(sortEntries) : [];
            const name = entries.find((entry) => entry.task.timelineName)?.task.timelineName || "";
            if (document.activeElement !== D.title) D.title.value = name;
            render();
        } else if (event.data.type === "timesheetx:open-timelines-data" && isOpenTimelinesView) {
            timelines = Array.isArray(event.data.timelines) ? event.data.timelines : [];
            renderOpenTimelines();
        } else if (event.data.type === "timesheetx:link-result") {
            if (event.data.ok) {
                sourceId = null;
                pendingLink = false;
            }
            setStatus(event.data.message || (event.data.ok ? "Branch created." : "Branch could not be created."));
            render();
        }
    });
    window.addEventListener("storage", (event) => {
        if (event.key !== HISTORY_KEY) return;
        if (isOpenTimelinesView) {
            sendToOpener({ type: "timesheetx:timeline-ready" });
        } else if (loadFromStorage()) {
            render();
        }
    });
    D.close.addEventListener("click", () => window.close());
    D.title.addEventListener("change", () => {
        if (!isOpenTimelinesView) sendToOpener({
            type: "timesheetx:rename-timeline",
            targetTimelineId: timelineId,
            name: D.title.value,
        });
    });
    window.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && pendingLink) {
            sourceId = null;
            pendingLink = false;
            setStatus("Branch selection canceled.");
            render();
        }
    });
    window.addEventListener("resize", () => {
        if (!isOpenTimelinesView) render();
    });

    if (isOpenTimelinesView) {
        D.graph.hidden = true;
        D.list.hidden = false;
        renderOpenTimelines();
    } else if (!timelineId) {
        setStatus("This window was opened without a timeline.");
    } else if (loadFromStorage()) {
        render();
    }
    if (!sendToOpener({ type: "timesheetx:timeline-ready" }) && !entries.length) {
        setStatus(isOpenTimelinesView
            ? "Open this window from TimeSheetX to view open timelines."
            : "Open this window from a timesheet entry to view its timeline.");
    }
})();
