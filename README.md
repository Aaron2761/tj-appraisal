# Tomato Jos – Annual Employee Performance Evaluation

## How people use it
| Who | Steps |
|---|---|
| **Staff** | Open the site → **Staff** → enter the shared **staff password** (`TJstaff@2026`) → pick **department** (→ **section** if it has sub-departments, e.g. Processing → Quality Assurance) → pick **name** → answer → **Submit** → **Download PDF** |
| **Manager / Supervisor** | **Manager / HR** → sign in (username + password from HR) → sees all their team's forms → **Review** → score every question, final rating, comments, career plan → **Submit my review** → PDF |
| **HR** | Sign in → **Dashboard** (who filed, which managers reviewed, filters, all PDFs, Excel) and **Set-up** (departments & sub-departments, manager logins, staff, **question sets**, staff password, period) |

Flow: `Staff submits → Manager submits → HR confirms (Completed)`. Managers/HR can "Return" a form for corrections.

**HR login:** `hr@tomatojos.net` / `admin123` (typing `admin 123` also works). Change it afterwards via **Password** in the top bar.
**Staff password:** `TJstaff@2026` (HR can change it: Set-up → Period & access).

## Different questions for different departments / levels
Set-up → **Questions**. Every question set has a **department** (it also covers that department's sub-departments) and a **level** (Staff / Supervisor / Manager / All).
Each person automatically receives the **most specific** matching set:
1. their own sub-department, then the parent department, then "All departments";
2. a set for their exact level beats a set for all levels.

Already loaded for you (from your Word forms): **Quality Assurance – Staff**, **Packaged Foods – Staff**, **Human Resources – Staff**, and a **Default** set for everyone else.
To add supervisor/manager questions: *Questions → New question set* (or *Duplicate* an existing one), choose department + level "Supervisor" or "Manager", edit the questions, save.
Each staff member's **level** is set under *Staff* (it decides which set they get). A manager who is themselves appraised should also be added under *Staff* with level "Manager".

Starter departments: Human Resources, Processing → (Packaged Foods, Quality Assurance). Rename, move or delete them under *Departments*.

## 1) Run on your computer
Needs Node.js 18.18+. No accounts needed.
```bash
npm install
npm start        # builds and runs at http://localhost:3000   (or: npm run dev)
```
Data is saved in `data/db.json` (back it up; delete it to start fresh).

## 2) Host on Vercel
Vercel has no permanent disk, so online it saves data in a free Supabase database.
1. **Supabase** → New project → *SQL Editor* → paste `supabase/schema.sql` → **Run**. *Project Settings → API*: copy the **Project URL** and **service_role** key.
2. Upload this folder to **GitHub**.
3. **Vercel** → *Add New → Project* → import the repo → **Environment Variables**:
   `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `AUTH_SECRET` (any long random text), `ADMIN_USERNAME` = `hr@tomatojos.net`, `ADMIN_PASSWORD` = a strong first password, optionally `STAFF_PASSWORD`.
4. **Deploy** → open the site → sign in as HR.

## HR set-up order
1. **Departments** – add departments; for a sub-department choose its parent.
2. **Managers** – create each manager (a password is generated and stays visible until they change it).
3. **Staff** – add one by one or upload a CSV (columns: `full_name, department, level, job_title, date_of_employment, manager_username`; use `Processing / Quality Assurance` for sub-departments).
4. **Questions** – check/edit the question sets.
5. Give staff the website link and the staff password.

## Notes
* The PDF uses standard fonts: dot-below letters (ọ, ẹ, ṣ) print as plain letters in the PDF; the website shows them correctly.
* A form that is still blank refreshes to the latest question set; submitted forms keep the questions they were answered with.
