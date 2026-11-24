# Guide to the Vidalia onion QMRA project

Read these in order if you are new to the folder.

1. [User guide](USER_GUIDE.md) covers what the dashboard shows, how to run it, and how a new MATLAB run gets onto the screen.
2. [How data moves](HOW_DATA_MOVES.md) is the same path with the function and file names filled in.
3. [Data files](DATA_FILES.md) lists every JSON the browser can load, the farm setting inside it, and the places where the filename and the button do not match.
4. [File catalog](FILE_CATALOG.md) says what each source file is responsible for.
5. [Knowledge transfer](KNOWLEDGE_TRANSFER.md) is the handover: the tools used for each task, how the team works, how to add a scenario, and the open issues.

`Vidalia-Onion-Project-Guide.zip` at the project root is the whole project in one folder: these five guides, both READMEs, the commented source code, the MATLAB scripts, and the JSON in `dashboard/public/data/`. It leaves out `node_modules/`, `dist/` and git history. Unzip it, open `docs/README.md`, and run `npm ci` in `dashboard/` if you want to start the app. The comments at the top of each source file match the catalog.
