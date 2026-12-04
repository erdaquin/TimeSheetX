# Version 2.01

**CURRENT RELEASE** — Menu and workflow refinement.

- Moved browser Save History into File and clarified Import/Export History file commands.
- Removed the New Entry button so drag-to-create remains the primary entry workflow.
- Replaced the Daily Notes formatting toolbar with an instant Markdown editor and kept existing formatted notes readable.
- Preserved the Aqua visual identity.

# Version 1.11

Integrated Daily Notes window chrome.

- Added a dedicated Daily Notes title bar styled to match the day-boundary selector.
- Converted the text-formatting row into an attached sub-bar beneath the title bar.
- Added a compact Format label and separator between inline and list controls.
- Updated Daily Notes chrome for light mode, dark mode, responsive layouts, and proper rounded clipping.
- Adopted the 1.01, 1.02, and onward version-numbering scheme.

# Version 1.10

Help and release documentation.

- Added a Help menu-bar item.
- Added comprehensive categorized help with a persistent sidebar.
- Added a version-by-version changelog using the same two-pane interface.
- Added keyboard navigation and responsive layouts for both documentation systems.

# Version 1.09

Preferences and cleaner menu feedback.

- Added File → Preferences.
- Moved Dark mode from the toolbar into an extensible Preferences window.
- Changed menu selection feedback to a solid blue highlight.
- Added a second File-menu separator around Preferences.

# Version 1.08

Menu-bar foundation.

- Added the File menu to the toolbar.
- Moved Save History, Open History, and current status into the dropdown.
- Renamed the alarm control.
- Added menu keyboard navigation and outside-click dismissal.

# Version 1.07

Alarm popover layout refinement.

- Widened the alarm editor to prevent delete-button clipping.
- Moved weekday selectors to the left of the time field.
- Reduced excess whitespace under the add-alarm command.
- Improved narrow-window layout behavior.

# Version 1.06

Recurring alarm schedules.

- Added Monday-through-Sunday recurrence selectors.
- Made alarms with no selected weekdays run only on their creation date.
- Added recurrence migration for existing alarms.
- Corrected content leaking beyond rounded popover corners.

# Version 1.05

Button-driven alarm editing.

- Removed OK and Cancel from the alarm popover.
- Made the Alarms button save and close the editor when clicked again.
- Preserved OK only for acknowledging active alarms.

# Version 1.04

Compact alarm popover.

- Replaced the full-screen alarm editor with an anchored speech-bubble menu.
- Matched the existing Aqua chrome and scale.
- Kept the large blue full-screen treatment for active alarms.
- Added automatic viewport-aware positioning.

# Version 1.03

Initial alarm system.

- Added configurable scheduled alarms.
- Added the iOS 6-inspired blue alarm dialog.
- Added per-day persistence and automatic time checks.
- Added light, dark, responsive, and reduced-motion treatments.

# Version 1.02

Code and notes-editor maintenance.

- Replaced deprecated document.execCommand formatting.
- Added note HTML sanitization.
- Removed unused CSV parsing code.
- Converted global mouse properties to named event listeners.
- Separated note behavior into a NotesController.

# Version 1.01

First visual correction in this release line.

- Removed the oversized gap between text and following bullet or numbered lists.
- Scoped the fix to the Daily Notes editor.
- Preserved the existing timesheet behavior and visual theme.

# Original Build

The inherited TimeSheetX baseline.

- Daily timeline with draggable half-hour entries.
- Overlapping-entry handling and counted-hour totals.
- Per-day notes and browser-based history storage.
- JSON history open and save operations.
- Aqua-inspired light and dark visual themes.
