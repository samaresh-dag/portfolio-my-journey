/**
 * Portfolio Content & Progression Data.
 * Edit levels, story dialogue beats, 19 world skills, and Arsenal
 * categories here without touching any rendering or engine logic.
 */
/* ---------------------------------------------------------
         4. STAGES, STORY DIALOGUE, COLLECTIBLE SKILLS & ARSENAL
         --------------------------------------------------------- */
      const STAGES = [
        { idx: 0, x: 0, sub: 'HOME · SAMARESH.DAG', title: 'HOME SCREEN', banner: false },
        { idx: 1, x: 2060, sub: 'LEVEL 01 · 2019 – 2023', title: 'NIE MYSORE', banner: true },
        { idx: 2, x: 4550, sub: 'LEVEL 02 · PLACEMENTS', title: 'THE RETRY LOOP', banner: true },
        { idx: 3, x: 6900, sub: 'LEVEL 03 · MONTHS 1–8', title: 'QA INTERN @ SABRE', banner: true },
        { idx: 4, x: 8780, sub: 'LEVEL 04 · 2023 – 2026', title: 'DATA ENGINEER @ SABRE', banner: true },
        { idx: 5, x: 11380, sub: 'LEVEL 05 · JUL 2026 – PRESENT', title: 'WELLS FARGO · CONSENT ENGINE', banner: true },
        { idx: 6, x: 12860, sub: 'LEVEL 06 · MODERNIZATION', title: 'CLOUD LAKEHOUSE & EDL DQ', banner: true },
        { idx: 7, x: 14560, sub: 'LEVEL 07 · COMPLETE STACK', title: 'THE ARSENAL & FINALE', banner: false },
      ];

      const DIALOGUE_BEATS = [
        {
          minX: 1850,
          maxX: 2580,
          mood: 'determined',
          text: '2019 — Stepping through the heritage arch of NIE, Mysore. Time to build CS fundamentals from the ground up.',
        },
        {
          minX: 2580,
          maxX: 3360,
          mood: 'focused',
          text: 'C/C++, DSA, SQL, OS & Systems — climbing year by year toward engineering discipline.',
        },
        {
          minX: 3360,
          maxX: 4480,
          mood: 'proud',
          text: 'B.E. Computer Science · 9.30 CGPA! Graduation cap tossed — next stop: campus placements.',
        },
        {
          minX: 4480,
          maxX: 5540,
          mood: 'resilient',
          text: 'Placement season hits hard. Tech round rejected. Managerial round rejected. Kept debugging and retry.',
        },
        {
          minX: 5540,
          maxX: 6380,
          mood: 'glitching',
          text: 'Two Final HR rejections back-to-back. Four 403s in a row — signal glitches, but the DAG never aborts.',
        },
        {
          minX: 6380,
          maxX: 6920,
          mood: 'triumphant',
          text: 'Attempt 05: 200 OK — Sabre says YES! Not the exact title I imagined yet, but my launchpad is live.',
        },
        {
          minX: 6920,
          maxX: 7580,
          mood: 'focused',
          text: 'First months in CargoRM QA — mastering API validation, regression testing, and release sanity cycles.',
        },
        {
          minX: 7580,
          maxX: 8220,
          mood: 'inspired',
          text: 'Built a Selenium automation suite that replaced a 2-day manual sanity check — proving my engineering grit.',
        },
        {
          minX: 8220,
          maxX: 8880,
          mood: 'upgraded',
          text: 'Role Compiler complete: transitioned from QA Intern into full-time Data Engineer at Sabre!',
        },
        {
          minX: 8880,
          maxX: 9840,
          mood: 'architect',
          text: 'Shipping production PySpark, Airflow & BigQuery ETL pipelines orchestrated via Terraform for AI & UI teams.',
        },
        {
          minX: 9840,
          maxX: 10520,
          mood: 'sharp',
          text: 'Right-sized GCP Dataproc clusters from n2-highmem-4 to n2/e2-standard-4 — cutting monthly compute spend by 30%.',
        },
        {
          minX: 10520,
          maxX: 11280,
          mood: 'confident',
          text: 'Engineered a daily Discrepancy Radar across Trip, Service & ConfiguredOrder — cutting manual checks by 95%.',
        },
        {
          minX: 11280,
          maxX: 12680,
          mood: 'executive',
          text: 'Jul 2026: Joined Wells Fargo — engineering the Consent Engine (100+ pipelines, 1B+ rows) for real-time TCPA privacy.',
        },
        {
          minX: 12680,
          maxX: 13660,
          mood: 'modernizing',
          text: 'Leading Cloud Lakehouse Modernization: migrating legacy EDL Hive tables to Apache Iceberg on Data Private Cloud.',
        },
        {
          minX: 13660,
          maxX: 14480,
          mood: 'vigilant',
          text: 'Automated EDL Data Quality SLAs block stale Do-Not-Contact feeds across completeness, timeliness & volume.',
        },
        {
          minX: 14480,
          maxX: 15820,
          mood: 'complete',
          text: 'Every tool in the Arsenal earned in production — Python, Spark, Airflow, Iceberg, GCP & Terraform.',
        },
        {
          minX: 15820,
          maxX: 17200,
          mood: 'ready',
          text: 'DAG Complete · Exit Code 0. Ready for the next distributed data challenge — let’s connect!',
        },
      ];

      const WORLD_SKILLS = [
        // Level 03: QA Intern @ Sabre
        { id: 'SQL', x: 7455, yOff: 126, collected: false },
        { id: 'Selenium', x: 7985, yOff: 118, collected: false },
        { id: 'Jenkins', x: 8135, yOff: 152, collected: false },
        // Level 04: Data Engineer @ Sabre
        { id: 'Python', x: 8465, yOff: 122, collected: false },
        { id: 'GCS', x: 8660, yOff: 150, collected: false },
        { id: 'PySpark', x: 8865, yOff: 124, collected: false },
        { id: 'Pub/Sub', x: 9055, yOff: 152, collected: false },
        { id: 'Airflow', x: 9665, yOff: 142, collected: false },
        { id: 'Distributed Data Processing', x: 9910, yOff: 116, collected: false },
        { id: 'Dataproc', x: 10330, yOff: 148, collected: false },
        { id: 'Terraform', x: 10515, yOff: 120, collected: false },
        { id: 'BigQuery', x: 11020, yOff: 142, collected: false },
        { id: 'MongoDB', x: 11215, yOff: 118, collected: false },
        // Level 05: Wells Fargo · Consent Engine
        { id: 'AutoSys', x: 11730, yOff: 128, collected: false },
        { id: 'Apache Spark', x: 12440, yOff: 122, collected: false },
        { id: 'GitHub Actions', x: 12690, yOff: 148, collected: false },
        // Level 06: Wells Fargo · Cloud Lakehouse & EDL Data Quality
        { id: 'Hive / Hadoop', x: 12930, yOff: 118, collected: false },
        { id: 'Apache Iceberg', x: 13595, yOff: 132, collected: false },
        { id: 'Data Quality SLAs', x: 14295, yOff: 128, collected: false },
      ];

      const ARSENAL_CATEGORIES = [
        {
          title: 'CORE & COMPUTE',
          color: '#38bdf8',
          items: ['Python', 'SQL', 'PySpark', 'Apache Spark', 'Selenium'],
        },
        {
          title: 'ORCHESTRATION & CI/CD',
          color: '#34d399',
          items: ['Airflow', 'AutoSys', 'GitHub Actions', 'Jenkins'],
        },
        {
          title: 'CLOUD & LAKEHOUSE',
          color: '#facc15',
          items: ['BigQuery', 'Dataproc', 'Apache Iceberg', 'Hive / Hadoop', 'GCS'],
        },
        {
          title: 'INFRA & DATA SYSTEMS',
          color: '#c084fc',
          items: ['Terraform', 'Pub/Sub', 'MongoDB', 'Data Quality SLAs', 'Distributed Data Processing'],
        },
      ];

      const ARSENAL_FLAT = ARSENAL_CATEGORIES.flatMap((c) => c.items);
      const TOTAL_SKILLS = new Set([...WORLD_SKILLS.map((s) => s.id), ...ARSENAL_FLAT]).size;

export {
  STAGES,
  DIALOGUE_BEATS,
  WORLD_SKILLS,
  ARSENAL_CATEGORIES,
  ARSENAL_FLAT,
  TOTAL_SKILLS,
};
