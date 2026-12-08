# Getting Started

TimeSheetX is a self-contained daily timesheet, notes, and task application. All working data stays in this browser unless a history file is explicitly saved.

## Basic workflow

1. Choose the work date in the toolbar.
2. Set the day bounds above the timeline if necessary.
3. Drag down an empty part of the timeline to create a time entry.
4. Type a description and press `Enter`.
5. Add daily notes or checklist tasks as needed.

> **Storage:** ordinary edits save automatically to browser storage. Use **File → Save History** to create a portable backup.

# Time Entries

The timeline records work in 30-minute increments.

## Create an entry

Click and drag vertically through an empty area. A drag of at least 30 minutes creates an entry and immediately opens its title field.

## Edit an entry

- Double-click an entry to rename it.
- Drag the top or bottom handle to resize it.
- Use the category dropdown shown on a counted entry to assign a category and its color. ETC entries do not use categories.
- Use the `E` control to mark the entry as ETC, which excludes it from counted hours.
- Use the red delete control to remove the entry.

## Overlapping work

Drag from an existing entry and move far enough to begin an overlapping entry. Newer overlapping entries take precedence in the counted-hours total, preventing the same minutes from being counted twice.

# Entry timelines

Open an entry's timeline menu to link or unlink it, view its timeline, or terminate its branch. Choose **Link**, then open another entry's menu and choose **Link to selected entry** to connect them. The selected entry becomes the branch source; you can choose **Link** on an already-linked entry to add another branch, and linking a standalone entry to an existing timeline adds it as a child of the selected timeline entry. **Unlink** remains available on linked entries while no link is in progress. Press Escape or choose **Cancel linking** to cancel. Choose **View timeline** to open the graph, or **Terminate branch** to mark it completed. Completed branches cannot be extended until reopened.

The timeline graph opens in its own pop-up window. It lays entries out horizontally and connects branches. Choose **Branch from here** on a source entry, then **Connect from selected entry** on a destination. If the browser blocks the pop-up, allow pop-ups for TimeSheetX and try again.

Use **Timeline > View open timelines** to see every tree with at least one unterminated leaf branch. Name a tree in either this list or its graph window; the name is shared across the tree.

# Dates and Hours

Each date has independent entries, notes, checklist tasks, and bounds. Dates without saved bounds use the defaults set in File > Preferences.

## Change dates

Use the left and right arrows for adjacent days, or select a date directly in the date field.

## Day bounds

The Day Start and Day End controls determine the visible timeline for the selected date. Extending the bounds adds visible time and keeps existing entries. Shortening the bounds keeps entries in the remaining area and warns before removing any time that falls outside the new bounds. Set the defaults for dates without saved bounds in File > Preferences > Default Day Boundaries.

## Totals

The large total shows counted time. The smaller ETC total shows time deliberately excluded from the counted total.

## Current-time line

When today's date is visible and the current time falls inside the configured bounds, a blue marker identifies the current time.

# Daily Notes

Daily Notes stores formatted information separately for each date. Notes are saved as Markdown.

## Formatting

Type Markdown directly in the editor; common formatting appears as you type:

- `# ` through `###### ` at the start of a line creates a heading.
- `- `, `* `, or `+ ` creates a bullet; `1. ` creates a numbered list.
- Surround text with `**double asterisks**` for bold, `*single asterisks*` for italic, `~~tildes~~` for strikethrough, or `` `backticks` `` for inline code, then type a space.
- Existing underlined notes remain underlined when loaded.

## Saving and security

Notes save automatically after editing. Older history files that saved notes as formatted HTML are converted to Markdown when loaded, preserving their supported formatting. Imported note markup is sanitized before conversion.

# Files and History

The File menu handles portable backups and application preferences.

## Export History

Select Preset or Specific range. To-date presets use the current calendar period and end today. Full-period presets use the previous completed week, month, quarter, or year. Weeks start on Monday. All includes the entire history. Specific range includes both selected dates. Daily tasks and categories are included. Importing an export replaces the entire current history.

## Import History

Replaces the browser's current TimeSheetX history with the selected compatible JSON backup after confirmation. New backups also restore categories. Older backups without categories keep the current category list.

> **Important:** opening a history file replaces the entire current history. Save a backup first if the existing data may still be needed.

## Status

The bottom of the File menu reports recent save, open, synchronization, and date-view activity.

# Preferences

Open Preferences from the File menu.

## Categories

Categories define the name and color used by counted entries. Preferences lets you add, remove, rename, and recolor categories; the task dropdown uses the current category list.

## Default day boundaries

The Default Day Boundaries selectors set the start and end times used for dates that do not already have saved bounds. Changing these defaults does not change bounds already saved for other dates.

## Dark mode

The Dark mode switch changes the full interface to the darker Aqua treatment. The choice is saved in browser storage and restored the next time TimeSheetX opens.

The Preferences window is structured into sections so additional application settings can be introduced without crowding the toolbar.

# Keyboard and Accessibility

Primary dialogs and menus include keyboard navigation and accessible labels.

## Common keys

- `Enter` accepts a time-entry title.
- `Esc` cancels a new title, closes menus, or closes an open dialog.
- `↑` and `↓` move through File and Help menu commands.
- `Tab` moves between controls using the browser's normal focus order.

## Reduced movement

If the operating system requests reduced motion, TimeSheetX disables its major interface animations.

# Troubleshooting

## History appears missing

Browser storage is specific to the browser profile and sometimes to the exact file location. Open the same file in the same browser profile, or restore a saved JSON history.

## An imported file is rejected

Only a TimeSheetX history JSON file is accepted. Renaming another file to `.json` does not make it compatible.

## Layout is cramped

Increase the browser width or zoom out slightly. TimeSheetX also switches to stacked and compact layouts on narrower screens.
