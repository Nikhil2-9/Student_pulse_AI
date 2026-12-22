"""Static reference data: target roles, skill aliases, learning resources, certifications.

In production this lives in Postgres (roles, role_skills) and pgvector (resources + embeddings).
"""

# role slug -> (title, description, [(skill, required level 1-5, importance 1-3)])
ROLES = {
    "data-analyst": (
        "Data Analyst",
        "Turns raw data into decisions with SQL, spreadsheets, statistics and dashboards.",
        [("SQL", 4, 3), ("Python", 3, 3), ("Statistics", 3, 3), ("Excel", 4, 2), ("Power BI", 3, 2),
         ("Pandas", 3, 2), ("Data Visualization", 3, 2), ("Machine Learning", 2, 1)],
    ),
    "software-engineer": (
        "Software Engineer",
        "Builds reliable software: strong DSA, OOP, one main language, APIs, Git and databases.",
        [("Data Structures & Algorithms", 4, 3), ("OOP", 4, 3), ("Java", 3, 2), ("Python", 3, 2),
         ("SQL", 3, 2), ("Git", 3, 2), ("REST APIs", 3, 2), ("System Design", 2, 1)],
    ),
    "ml-engineer": (
        "ML Engineer",
        "Trains, evaluates and ships machine-learning models to production.",
        [("Python", 4, 3), ("Machine Learning", 4, 3), ("Statistics", 3, 3), ("Deep Learning", 3, 2),
         ("Pandas", 3, 2), ("SQL", 2, 1), ("Git", 2, 1), ("MLOps", 2, 1)],
    ),
    "full-stack-developer": (
        "Full-Stack Developer",
        "Builds complete web apps: React front end, Node/REST back end and a database.",
        [("JavaScript", 4, 3), ("React", 4, 3), ("HTML/CSS", 4, 3), ("Node.js", 3, 2), ("SQL", 3, 2),
         ("REST APIs", 3, 2), ("Git", 3, 2), ("TypeScript", 2, 1)],
    ),
}

# lower-case keyword -> canonical skill name (used by the offline resume parser and project matching)
ALIASES = {
    "sql": "SQL", "mysql": "SQL", "postgres": "SQL", "postgresql": "SQL", "sqlite": "SQL", "oracle sql": "SQL",
    "python": "Python", "pandas": "Pandas", "numpy": "Pandas",
    "statistics": "Statistics", "probability": "Statistics", "hypothesis testing": "Statistics",
    "excel": "Excel", "ms excel": "Excel", "spreadsheets": "Excel", "google sheets": "Excel",
    "power bi": "Power BI", "powerbi": "Power BI", "dax": "Power BI",
    "tableau": "Data Visualization", "matplotlib": "Data Visualization", "seaborn": "Data Visualization",
    "data visualization": "Data Visualization", "plotly": "Data Visualization",
    "machine learning": "Machine Learning", "scikit-learn": "Machine Learning", "sklearn": "Machine Learning",
    "regression": "Machine Learning", "classification": "Machine Learning",
    "deep learning": "Deep Learning", "tensorflow": "Deep Learning", "pytorch": "Deep Learning", "keras": "Deep Learning",
    "cnn": "Deep Learning", "nlp": "Deep Learning",
    "mlops": "MLOps", "mlflow": "MLOps", "docker": "MLOps",
    "dsa": "Data Structures & Algorithms", "data structures": "Data Structures & Algorithms",
    "algorithms": "Data Structures & Algorithms", "leetcode": "Data Structures & Algorithms",
    "oop": "OOP", "object oriented": "OOP", "object-oriented": "OOP",
    "java": "Java", "spring": "Java",
    "git": "Git", "github": "Git",
    "rest api": "REST APIs", "rest apis": "REST APIs", "restful": "REST APIs", "fastapi": "REST APIs", "flask": "REST APIs", "express": "Node.js",
    "system design": "System Design", "microservices": "System Design",
    "javascript": "JavaScript", "js": "JavaScript", "es6": "JavaScript",
    "react": "React", "reactjs": "React", "next.js": "React", "nextjs": "React",
    "node": "Node.js", "node.js": "Node.js", "nodejs": "Node.js",
    "html": "HTML/CSS", "css": "HTML/CSS", "tailwind": "HTML/CSS", "bootstrap": "HTML/CSS",
    "typescript": "TypeScript", "ts": "TypeScript",
}

ALL_SKILLS = sorted({s for _, _, skills in ROLES.values() for s, _, _ in skills})

# skill -> list of (title, url, hours)
RESOURCES = {
    "SQL": [("SQLBolt interactive SQL lessons", "https://sqlbolt.com", 6),
            ("Mode SQL Tutorial (intermediate + advanced)", "https://mode.com/sql-tutorial", 10)],
    "Python": [("Python for Everybody", "https://www.py4e.com", 20)],
    "Statistics": [("Khan Academy: Statistics & Probability", "https://www.khanacademy.org/math/statistics-probability", 15)],
    "Excel": [("Excel Skills for Business (Coursera)", "https://www.coursera.org/specializations/excel", 18)],
    "Power BI": [("Microsoft Learn: Power BI training", "https://learn.microsoft.com/training/powerplatform/power-bi", 12)],
    "Pandas": [("Kaggle Learn: Pandas", "https://www.kaggle.com/learn/pandas", 4)],
    "Data Visualization": [("Kaggle Learn: Data Visualization", "https://www.kaggle.com/learn/data-visualization", 4)],
    "Machine Learning": [("Kaggle Learn: Intro to Machine Learning", "https://www.kaggle.com/learn/intro-to-machine-learning", 3),
                         ("Machine Learning Specialization (Coursera)", "https://www.coursera.org/specializations/machine-learning-introduction", 30)],
    "Deep Learning": [("fast.ai Practical Deep Learning", "https://course.fast.ai", 25)],
    "MLOps": [("Made With ML", "https://madewithml.com", 15)],
    "Data Structures & Algorithms": [("NeetCode roadmap", "https://neetcode.io/roadmap", 40)],
    "OOP": [("Refactoring.Guru: design patterns", "https://refactoring.guru/design-patterns", 10)],
    "Java": [("MOOC.fi Java Programming", "https://java-programming.mooc.fi", 30)],
    "Git": [("Pro Git book", "https://git-scm.com/book", 6)],
    "REST APIs": [("FastAPI tutorial", "https://fastapi.tiangolo.com/tutorial/", 8)],
    "System Design": [("The System Design Primer", "https://github.com/donnemartin/system-design-primer", 20)],
    "JavaScript": [("javascript.info", "https://javascript.info", 25)],
    "React": [("react.dev: Learn React", "https://react.dev/learn", 15)],
    "Node.js": [("Node.js: Learn", "https://nodejs.org/en/learn", 12)],
    "HTML/CSS": [("MDN: Learn web development", "https://developer.mozilla.org/en-US/docs/Learn_web_development", 20)],
    "TypeScript": [("TypeScript Handbook", "https://www.typescriptlang.org/docs/handbook/intro.html", 8)],
}

# role slug -> (certificate name, issuer, skills it proves)
CERTS = {
    "data-analyst": ("Microsoft Power BI Data Analyst (PL-300)", "Microsoft", ["Power BI", "Data Visualization"]),
    "software-engineer": ("AWS Certified Cloud Practitioner", "Amazon Web Services", ["System Design"]),
    "ml-engineer": ("Machine Learning Specialization", "DeepLearning.AI", ["Machine Learning", "Python"]),
    "full-stack-developer": ("Meta Front-End Developer Certificate", "Meta", ["React", "JavaScript", "HTML/CSS"]),
}

# Common certifications offered as quick picks during onboarding: (name, issuer, skills it proves)
CERT_OPTIONS = [
    ("Microsoft Power BI Data Analyst (PL-300)", "Microsoft", ["Power BI", "Data Visualization"]),
    ("Google Data Analytics Professional Certificate", "Google / Coursera", ["SQL", "Excel", "Data Visualization"]),
    ("Python for Data Science", "NPTEL", ["Python", "Pandas"]),
    ("SQL (Intermediate)", "HackerRank", ["SQL"]),
    ("Excel Skills for Business", "Macquarie University / Coursera", ["Excel"]),
    ("Statistics with Python Specialization", "University of Michigan / Coursera", ["Statistics", "Python"]),
    ("Machine Learning Specialization", "DeepLearning.AI", ["Machine Learning", "Python"]),
    ("Deep Learning Specialization", "DeepLearning.AI", ["Deep Learning"]),
    ("Programming in Java", "NPTEL", ["Java", "OOP"]),
    ("Oracle Certified Professional: Java SE Developer", "Oracle", ["Java", "OOP"]),
    ("Programming, Data Structures and Algorithms using Python", "NPTEL", ["Data Structures & Algorithms", "Python"]),
    ("AWS Certified Cloud Practitioner", "Amazon Web Services", ["System Design"]),
    ("GitHub Foundations", "GitHub", ["Git"]),
    ("Meta Front-End Developer Professional Certificate", "Meta", ["React", "JavaScript", "HTML/CSS"]),
    ("Meta Back-End Developer Professional Certificate", "Meta", ["Python", "SQL", "REST APIs"]),
    ("Responsive Web Design", "freeCodeCamp", ["HTML/CSS"]),
    ("JavaScript Algorithms and Data Structures", "freeCodeCamp", ["JavaScript", "Data Structures & Algorithms"]),
]

# role slug -> project idea template
PROJECT_IDEAS = {
    "data-analyst": "Sales or placement dashboard: clean a public dataset, query it with {a}, and publish insights with {b}",
    "software-engineer": "Mini library-management service with {a} and {b}, tests and a README",
    "ml-engineer": "End-to-end prediction app: train with {a}, evaluate, and serve the model with {b}",
    "full-stack-developer": "Campus events app with {a} and {b}, login, and a deployed demo link",
}


def canonical(word: str) -> str | None:
    w = word.strip().lower()
    if not w:
        return None
    if w in ALIASES:
        return ALIASES[w]
    for s in ALL_SKILLS:
        if s.lower() == w:
            return s
    return None


def skills_in_text(text: str) -> set[str]:
    """Find canonical skills mentioned in free text (comma list or prose)."""
    import re

    t = " " + re.sub(r"[^a-z0-9.+#/& -]", " ", text.lower()) + " "
    found = set()
    for kw, skill in ALIASES.items():
        if re.search(r"(?<![a-z0-9])" + re.escape(kw) + r"(?![a-z0-9])", t):
            found.add(skill)
    for s in ALL_SKILLS:
        if s.lower() in t:
            found.add(s)
    return found
