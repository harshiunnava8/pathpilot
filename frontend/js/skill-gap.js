(() => {
  "use strict";

  const API = window.PathPilotAPI;

  const careers = {
    "Software Engineer": [
      ["Programming fundamentals", 4],
      ["Data structures and algorithms", 4],
      ["Database design", 3],
      ["Web development", 4],
      ["Version control", 3],
      ["Software testing", 3],
      ["System design", 3],
      ["Technical communication", 3]
    ],
    "AI / ML Engineer": [
      ["Python programming", 4],
      ["Mathematics", 3],
      ["Statistics", 3],
      ["Machine learning algorithms", 4],
      ["Data preparation", 3],
      ["Deep learning", 3],
      ["Model evaluation", 4],
      ["Model deployment", 3],
      ["Technical communication", 3]
    ],
    "Cybersecurity Analyst": [
      ["Networking", 4],
      ["Linux and operating systems", 3],
      ["Security fundamentals", 4],
      ["Scripting", 3],
      ["Threat analysis", 4],
      ["Incident response", 3],
      ["Security tools", 3],
      ["Technical communication", 3]
    ]
  };

  const levels = {
    1: "Beginner",
    2: "Basic",
    3: "Intermediate",
    4: "Advanced",
    5: "Expert"
  };

  let currentAssessment = null;

  function addStyles() {
    const style = document.createElement("style");
    style.textContent = `
      .sg-assessment { margin: 35px 0; padding: 30px; background: #fff;
        border: 1px solid #e7eaf2; border-radius: 20px; box-shadow: 0 8px 24px rgba(24,34,68,.06); }
      .sg-assessment h2 { margin-top: 0; }
      .sg-description { color: #778198; margin-bottom: 24px; }
      .sg-career-select { width: 100%; max-width: 500px; padding: 13px;
        border: 1px solid #d9deea; border-radius: 10px; background: white; }
      .sg-skill-list { display: grid; grid-template-columns: repeat(2,minmax(0,1fr));
        gap: 15px; margin: 24px 0; }
      .sg-skill-item { padding: 16px; background: #f8f9fd;
        border: 1px solid #e7eaf2; border-radius: 12px; }
      .sg-skill-item label { display: block; font-weight: 600; margin-bottom: 8px; }
      .sg-skill-item select { width: 100%; padding: 10px;
        border: 1px solid #d9deea; border-radius: 8px; background: white; }
      .sg-actions { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
      .sg-button { border: 0; border-radius: 10px; padding: 13px 22px;
        background: #5749d4; color: white; font-weight: 600; cursor: pointer; }
      .sg-button:disabled { opacity: .6; cursor: wait; }
      .sg-message { margin-top: 16px; color: #303a55; }
      .sg-results { margin-top: 25px; padding: 20px; background: #f8f9fd;
        border-radius: 12px; }
      .sg-results h3 { margin-top: 0; }
      .sg-results table { width: 100%; border-collapse: collapse; }
      .sg-results th, .sg-results td { padding: 10px; text-align: left;
        border-bottom: 1px solid #e7eaf2; }
      .sg-priority { color: #b45309; font-weight: 600; }
      @media(max-width:700px) {
        .sg-skill-list { grid-template-columns: 1fr; }
        .sg-assessment { padding: 20px; }
        .sg-results { overflow-x: auto; }
      }
    `;
    document.head.appendChild(style);
  }

  function createInterface() {
    const matrix = document.getElementById("gap-matrix");
    if (!matrix) {
      console.error("Skill Gap: matrix section not found.");
      return null;
    }

    const section = document.createElement("section");
    section.className = "section";
    section.id = "interactive-assessment";

    section.innerHTML = `
      <div class="container">
        <div class="sg-assessment">
          <div class="eyebrow">Interactive assessment</div>
          <h2>Assess your current skills</h2>
          <p class="sg-description">
            Choose a career, rate your current abilities honestly, and calculate
            the skills you should focus on next.
          </p>

          <form id="sg-form">
            <label for="sg-career"><strong>Choose your target career</strong></label>
            <br><br>
            <select id="sg-career" class="sg-career-select" required>
              ${Object.keys(careers).map(career =>
                `<option value="${career}">${career}</option>`
              ).join("")}
            </select>

            <div id="sg-skills" class="sg-skill-list"></div>

            <div class="sg-actions">
              <button class="sg-button" id="sg-submit" type="submit">
                Calculate and save my assessment
              </button>
              <button class="sg-button" id="sg-load" type="button">
                Load saved assessment
              </button>
            </div>
            <p id="sg-message" class="sg-message" role="status"></p>
          </form>

          <div id="sg-results" class="sg-results" hidden aria-live="polite"></div>
        </div>
      </div>
    `;

    matrix.parentNode.insertBefore(section, matrix);
    return section;
  }

  function renderSkillInputs(career, savedRatings = {}) {
    const container = document.getElementById("sg-skills");

    container.innerHTML = careers[career].map(([skill]) => `
      <div class="sg-skill-item">
        <label for="sg-${careers[career].indexOf(
          careers[career].find(item => item[0] === skill)
        )}">${skill}</label>
        <select class="sg-rating" required
          id="sg-${careers[career].indexOf(
            careers[career].find(item => item[0] === skill)
          )}"
          data-skill="${skill}">
          <option value="">Select your current level</option>
          ${Object.entries(levels).map(([value, label]) =>
            `<option value="${value}" ${
              Number(savedRatings[skill]) === Number(value) ? "selected" : ""
            }>${label}</option>`
          ).join("")}
        </select>
      </div>
    `).join("");
  }

  function calculate(career, ratings) {
    const requirements = careers[career];
    const skills = requirements.map(([name, target]) => {
      const current = Number(ratings[name]);
      const gap = Math.max(0, target - current);

      let status = "Near target";
      if (gap >= 3) status = "High priority";
      else if (gap === 2) status = "Moderate gap";
      else if (gap === 1) status = "Small gap";

      return {
        name,
        currentLevel: current,
        targetLevel: target,
        currentLabel: levels[current],
        targetLabel: levels[target],
        gap,
        status
      };
    });

    const currentTotal = skills.reduce((sum, skill) =>
      sum + skill.currentLevel, 0);
    const targetTotal = skills.reduce((sum, skill) =>
      sum + skill.targetLevel, 0);

    const readinessScore = Math.round(
      Math.min(100, (currentTotal / targetTotal) * 100)
    );

    return {
      career,
      readinessScore,
      skills,
      assessedAt: new Date().toISOString()
    };
  }

  function displayResults(assessment) {
    currentAssessment = assessment;

    const results = document.getElementById("sg-results");
    results.hidden = false;

    const rows = assessment.skills.map(skill => `
      <tr>
        <td>${skill.name}</td>
        <td>${skill.currentLabel}</td>
        <td>${skill.targetLabel}</td>
        <td class="${skill.gap >= 2 ? "sg-priority" : ""}">
          ${skill.status}
        </td>
      </tr>
    `).join("");

    results.innerHTML = `
      <h3>Your assessment results</h3>
      <p><strong>Target career:</strong> ${assessment.career}</p>
      <p><strong>Estimated readiness:</strong>
        ${assessment.readinessScore}/100</p>
      <p>This is a self-reported estimate based on your selected skill levels.</p>
      <table>
        <thead>
          <tr>
            <th>Skill</th>
            <th>Current</th>
            <th>Target</th>
            <th>Gap</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;

    updateExistingDashboard(assessment);
    updateExistingMatrix(assessment);
  }

  function updateExistingDashboard(assessment) {
    const panel = document.querySelector(".dashboard-layout .panel-body");

    if (panel) {
      panel.innerHTML = assessment.skills.map(skill => {
        const percentage = skill.currentLevel * 20;
        return `
          <div class="skill-row">
            <div>
              <span class="skill-name">${skill.name}</span>
              <span class="skill-category">${skill.currentLabel}</span>
            </div>
            <div class="skill-track">
              <span style="width:${percentage}%"></span>
            </div>
            <span class="skill-score">${percentage}%</span>
          </div>
        `;
      }).join("");
    }

    const score = document.querySelector(".score-number");
    if (score) {
      score.innerHTML = `${assessment.readinessScore}<small>/100</small>`;
    }

    const description = document.querySelector(".score-description");
    if (description) {
      description.textContent =
        "Estimated readiness calculated from your self-reported skill levels.";
    }

    const meter = document.querySelector(".score-meter span");
    if (meter) {
      meter.style.width = `${assessment.readinessScore}%`;
    }

    const foot = document.querySelector(".score-foot");
    if (foot) {
      foot.innerHTML = `
        <span>${assessment.career}</span>
        <span>${assessment.readinessScore}%</span>
      `;
    }
  }

  function updateExistingMatrix(assessment) {
    const tbody = document.querySelector("#gap-matrix .matrix tbody");
    if (!tbody) return;

    tbody.innerHTML = assessment.skills.map(skill => `
      <tr>
        <td>${skill.name}</td>
        <td><span class="level">${skill.currentLabel}</span></td>
        <td><span class="level">${skill.targetLabel}</span></td>
        <td><span class="gap-chip">${skill.status}</span></td>
        <td>${skill.gap > 0
          ? `Improve ${skill.name}`
          : "Maintain and demonstrate this skill"}</td>
      </tr>
    `).join("");

    const matrixDescription =
      document.querySelector("#gap-matrix .section-copy");

    if (matrixDescription) {
      matrixDescription.textContent =
        "Your skill gaps, calculated from your latest assessment.";
    }
  }

  function collectRatings() {
    const ratings = {};
    let complete = true;

    document.querySelectorAll(".sg-rating").forEach(select => {
      if (!select.value) complete = false;
      ratings[select.dataset.skill] = Number(select.value);
    });

    if (!complete) {
      throw new Error("Please select a level for every skill.");
    }

    return ratings;
  }

  async function saveAssessment(event) {
    event.preventDefault();

    const button = document.getElementById("sg-submit");
    const message = document.getElementById("sg-message");

    if (!API || !API.isSignedIn()) {
      message.textContent = "Please log in before saving your assessment.";
      return;
    }

    button.disabled = true;
    message.textContent = "Calculating your skill gaps...";

    try {
      const career = document.getElementById("sg-career").value;
      const ratings = collectRatings();
      const assessment = calculate(career, ratings);

      await API.saveRecord(
        "skill-assessment",
        `${career} skill assessment`,
        assessment
      );

      displayResults(assessment);
      message.textContent = "Assessment calculated and saved successfully.";
    } catch (error) {
      message.textContent = error.message || "Could not save your assessment.";
    } finally {
      button.disabled = false;
    }
  }

  async function loadAssessment() {
    const message = document.getElementById("sg-message");

    if (!API || !API.isSignedIn()) {
      message.textContent = "Please log in to load your saved assessment.";
      return;
    }

    try {
      message.textContent = "Loading your saved assessment...";

      const response = await API.getRecords("skill-assessment");
      const records = response.records || [];

      if (!records.length) {
        message.textContent = "You have no saved skill assessments yet.";
        return;
      }

      const latest = records[0].data;

      if (!latest || !careers[latest.career]) {
        message.textContent = "The saved assessment format is not recognized.";
        return;
      }

      document.getElementById("sg-career").value = latest.career;

      const ratings = {};
      latest.skills.forEach(skill => {
        ratings[skill.name] = skill.currentLevel;
      });

      renderSkillInputs(latest.career, ratings);
      displayResults(latest);

      message.textContent = "Your latest saved assessment has been loaded.";
    } catch (error) {
      message.textContent = error.message || "Could not load your assessment.";
    }
  }

  function init() {
    addStyles();

    const section = createInterface();
    if (!section) return;

    renderSkillInputs(Object.keys(careers)[0]);

    document.getElementById("sg-career").addEventListener("change", event => {
      renderSkillInputs(event.target.value);
      document.getElementById("sg-results").hidden = true;
      document.getElementById("sg-message").textContent = "";
    });

    document.getElementById("sg-form").addEventListener("submit", saveAssessment);
    document.getElementById("sg-load").addEventListener("click", loadAssessment);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
