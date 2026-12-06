# I&D Quality Demand Planning — Quick start

Your first ten minutes with the app: connect it, find your way around and do the daily work. Each step links to the chapter of the [User guide](USER-GUIDE.md) that tells more.

Every picture and the clip below were made from **synthetic data**: the app's built-in sample and made-up people (all `@example.com`). Your own screen shows your team's data.

<video controls muted preload="none" src="user-guide/media/clip-first-steps.webm" poster="user-guide/media/clip-first-steps.png" title="First steps in the app"></video>

*Clip: Home, the menu, My settings, Time Writing, My Tasks [Board] and My dashboard. The clip has no sound; every step is written out below.*

**Prefer to be shown around?** The first time you open the app, a short **guided tour** shows these steps on the real screens; it changes nothing. **Take the tour** in your profile (your initial at the top right) shows it again.

## 1. Connect and set up

The first time you open the app, **Get started** lists what to set up, in order. **Setup · n/4** in the top bar opens it again until every step is done.

![The Get started pop-up](user-guide/images/get-started.png)

1. **Connect Git storage.** Paste your GitHub token and press **Connect**. The team's connections, roles and setup are loaded.
2. **Enter your Azure DevOps token (PAT)** and press **Save PAT**. You enter one PAT per server.
3. **Set your work email.** **Detect from my token** reads it from Azure DevOps; confirm it with **Save email**. The app uses it to find your work.
4. **Fetch data** with **Fetch now**.

Each step has **ⓘ Info** with more help, and the optional steps below them (such as your region and role) can wait.

You can do the same later in **My settings** (click your initial at the top right): **Your work email** and **Servers and PATs**.

![My settings](user-guide/images/my-settings.png)

- **Your tokens stay with you.** The PAT and the GitHub token are kept only in this browser or desktop app: never in Git, a backup or SharePoint.
- **Writes go to the cloud only.** The app writes work items to dev.azure.com; an on-premises server is read only.
- **Just looking?** Press **Load synthetic sample** to try the app before you connect anything. Nothing is written while the sample is loaded; **↻ Refresh** in the top bar fetches your real data.

More: [Getting started](USER-GUIDE.md#getting-started).

## 2. Find your way around

![Home with the synthetic sample](user-guide/images/home.png)

- **Home** has one tile per area. Click a tile, or one of its small buttons to go straight to a page. The search box filters tiles and pages as you type.
- **The menu** on the left groups the pages: Data Insights, My Work, Release Details, On-Demand, Data & governance and Admin. You see only what your roles may open.
- **The top bar** shows the page title, the month, the data status with **↻ Refresh**, the theme button and your profile (My settings, User guide, Search settings with **Ctrl K**).
- **Background jobs.** Saves run in the background. Once one has started, the top bar shows **⟳ n running**, then the result; click it for each job's details.
- **A greyed-out button says why**, in a line next to it: your role, Git storage not connected, the sample loaded, or someone else editing the row.

![A greyed-out button with its reason](user-guide/images/disabled-reason.png)

More: [Finding your way around](USER-GUIDE.md#finding-your-way-around) and [Roles and rights](USER-GUIDE.md#roles-and-rights).

## 3. Daily work

**Write your time.** Open **My Work → Time Writing**.

![Time Writing](user-guide/images/time-writing.png)

1. Check the month in the top bar.
2. Enter **Planned** and **Actual** hours for each activity.
3. Add a suggested Feature with **Add**, or your own with **＋ Add a new activity**.
4. Press **Save**. The result shows in Background jobs.

Plan by the 5th of the month; enter the actuals by the 4th of the next month. After that the month is locked.

**See your open work.** **My Work → My Tasks [Board]** lists your open Features, User Stories, Bugs and Tasks. **Edit** changes an item in place; **Close** finishes it.

![My Tasks](user-guide/images/my-tasks.png)

**Check your month.** **Data Insights → My dashboard** shows your hours against your capacity, your open work and your releases. Each section links to the page where you act on it.

![My dashboard](user-guide/images/my-dashboard.png)

More: [Daily work](USER-GUIDE.md#daily-work).

## Next

- The full [User guide](USER-GUIDE.md): reports, Release Details, On-Demand pages, charts, sharing and Admin.
- Something not working? See [Troubleshooting and FAQ](USER-GUIDE.md#troubleshooting-and-faq).
