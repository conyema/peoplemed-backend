# Decisions

- [all] Mysql is primary - keep pgsql too. i switch based on the available funds & infrastructure as this is just a MVP or POC
- [4, 13, 19] nodemailer is primary others are options incase of a switch
- [11] Keep MongoDB job board
- [20] Plan a move to TypeScript
- [all] Commit Blueprint workflow files
- [9, 17, 18] Now: 1. Auto-Recruitment Job Matching (Our core value proposition) 2. Text-Based Community Chat/Forum (Driving platform engagement) 3. Paid Career Mentorship
- [22, 23, 24] Later: 4. Credit-based professional courses. 5. Medical Consultation. 6. Drug Availability and Accessibility.
- [23, 24] keep 5 and 6 as later
- [9] Chat or forum: yes - maybe in the future if not important or technically/resource demanding
- [22] "Credit-based": CPD credits from professional bodies
- [23, 24] Items 5 and 6 (patient and pharmacy users, regulatory constraints, scope before leaving Later): ok
- [all] backend goes on cPanel too
- [all] cPanel Node.js version: 22.24.0 (the one i use currently)
- [all] API domain: api.peoplemed.ng
- [all] Deploys: sometime git pull insode cPanel at other times, direct file/folder upload
- [12] Split item 12: 12a now, 12b later. 12a Access control and validation; 12b Consistent response shape, a contract change done with the frontend.
- [all] Feature branches start from and merge back into main, after catching main up to demo-mvp-mysql
