(() => {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const API = window.PathPilotAPI;
    const cards = [...document.querySelectorAll(".career-card")];
    const slotsContainer = document.querySelector(".selected-careers");
    const comparisonTable = document.querySelector(".comparison-table");
    const comparisonPanel = document.querySelector("#comparison");

    if (!cards.length || !slotsContainer || !comparisonPanel) {
      console.error("Career Comparison: required HTML elements were not found.");
      return;
    }

    const careers = cards.map((card, index) => {
      const metrics = [...card.querySelectorAll(".metric")].map(metric => ({
        name: metric.querySelector(".metric-head span")?.textContent.trim() || "",
        level: metric.querySelector(".metric-head b")?.textContent.trim() || ""
      }));

      return {
        id: `career-${index}`,
        name: card.querySelector("h3")?.textContent.trim() || `Career ${index + 1}`,
        group: card.dataset.group || "Other",
        description: card.querySelector(".card-description")?.textContent.trim() || "",
        focus: card.querySelector(".salary-row strong")?.textContent.trim() || "",
        metrics
      };
    });

    const checkboxes = cards.map(card => card.querySelector(".compare-toggle input"));
    const selected = new Set();

    const heading = comparisonPanel.querySelector(".comparison-heading");
    const hint = comparisonPanel.querySelector(".comparison-hint");

    const controls = document.createElement("div");
    controls.className = "shortlist-actions";
    controls.style.cssText = "display:flex;flex-wrap:wrap;gap:10px;margin:18px 0;";

    controls.innerHTML = `
      <button type="button" class="button" id="save-career-shortlist">
        Save shortlist
      </button>
      <button type="button" class="button button--ghost" id="load-career-shortlist">
        Load saved shortlist
      </button>
    `;

    heading.insertAdjacentElement("afterend", controls);

    const status = document.createElement("p");
    status.id = "shortlist-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.style.cssText = "margin:12px 0;color:#bdb5ff;font-size:14px;min-height:22px;";
    controls.insertAdjacentElement("afterend", status);

    const saveButton = document.querySelector("#save-career-shortlist");
    const loadButton = document.querySelector("#load-career-shortlist");

    function showStatus(message, isError = false) {
      status.textContent = message;
      status.style.color = isError ? "#ff9b9b" : "#bdb5ff";
    }

    function getSelectedCareers() {
      return careers.filter(career => selected.has(career.id));
    }

    function renderSlots() {
      const chosen = getSelectedCareers();

      slotsContainer.replaceChildren();

      for (let i = 0; i < 3; i++) {
        const career = chosen[i];
        const slot = document.createElement("div");
        slot.className = "selected-slot";

        const number = document.createElement("small");
        number.textContent = `Comparison slot 0${i + 1}`;

        const name = document.createElement("strong");
        name.textContent = career ? career.name : "No career selected";

        const detail = document.createElement("span");
        detail.textContent = career
          ? `${career.group} · ${career.focus}`
          : "Select a career above";

        slot.append(number, name, detail);
        slotsContainer.appendChild(slot);
      }

      if (hint) {
        hint.textContent = chosen.length
          ? `${chosen.length} of 3 comparison slots selected. Select up to three careers to compare.`
          : "Select up to three careers using the Shortlist controls above.";
      }

      renderMatrix(chosen);
    }

    function renderMatrix(chosen) {
      if (!comparisonTable) return;

      const thead = comparisonTable.querySelector("thead");
      const tbody = comparisonTable.querySelector("tbody");

      if (!thead || !tbody) return;

      thead.replaceChildren();
      tbody.replaceChildren();

      const headerRow = document.createElement("tr");
      const dimensionHeader = document.createElement("th");
      dimensionHeader.scope = "col";
      dimensionHeader.textContent = "Dimension";
      headerRow.appendChild(dimensionHeader);

      chosen.forEach(career => {
        const th = document.createElement("th");
        th.scope = "col";
        th.textContent = career.name;
        headerRow.appendChild(th);
      });

      thead.appendChild(headerRow);

      const dimensions = [
        {
          name: "Career category",
          value: career => career.group
        },
        {
          name: "Main work focus",
          value: career => career.focus
        },
        {
          name: "Role description",
          value: career => career.description
        }
      ];

      const metricNames = [...new Set(
        chosen.flatMap(career => career.metrics.map(metric => metric.name))
      )];

      metricNames.forEach(metricName => {
        dimensions.push({
          name: metricName,
          value: career => {
            const metric = career.metrics.find(item => item.name === metricName);
            return metric ? metric.level : "Not listed";
          }
        });
      });

      if (!chosen.length) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 1;
        cell.textContent = "Select careers above to build your comparison.";
        row.appendChild(cell);
        tbody.appendChild(row);
        return;
      }

      dimensions.forEach(dimension => {
        const row = document.createElement("tr");

        const label = document.createElement("th");
        label.scope = "row";
        label.textContent = dimension.name;
        row.appendChild(label);

        chosen.forEach(career => {
          const cell = document.createElement("td");
          cell.textContent = dimension.value(career) || "—";
          row.appendChild(cell);
        });

        tbody.appendChild(row);
      });
    }

    function updateCheckboxes() {
      checkboxes.forEach((checkbox, index) => {
        if (checkbox) {
          checkbox.checked = selected.has(careers[index].id);
        }
      });
    }

    checkboxes.forEach((checkbox, index) => {
      if (!checkbox) return;

      checkbox.addEventListener("change", () => {
        const career = careers[index];

        if (checkbox.checked) {
          if (selected.size >= 3) {
            checkbox.checked = false;
            showStatus("You can shortlist up to three careers at a time.", true);
            return;
          }

          selected.add(career.id);
        } else {
          selected.delete(career.id);
        }

        renderSlots();
        showStatus(`${selected.size} career(s) selected.`);
      });
    });

    saveButton.addEventListener("click", async () => {
      if (!API || typeof API.saveRecord !== "function") {
        showStatus("API connection is unavailable. Please check the backend setup.", true);
        return;
      }

      if (!API.isSignedIn()) {
        showStatus("Please log in before saving your shortlist.", true);
        return;
      }

      const chosen = getSelectedCareers();

      if (!chosen.length) {
        showStatus("Select at least one career before saving.", true);
        return;
      }

      saveButton.disabled = true;
      showStatus("Saving your shortlist...");

      try {
        const data = {
          careers: chosen.map(career => ({
            name: career.name,
            group: career.group,
            description: career.description,
            focus: career.focus,
            metrics: career.metrics
          })),
          savedAt: new Date().toISOString()
        };

        await API.saveRecord(
          "shortlist",
          "Career Comparison Shortlist",
          data
        );

        showStatus("Your career shortlist has been saved successfully.");
      } catch (error) {
        showStatus(error.message || "Could not save your shortlist.", true);
      } finally {
        saveButton.disabled = false;
      }
    });

    loadButton.addEventListener("click", async () => {
      if (!API || typeof API.getRecords !== "function") {
        showStatus("API connection is unavailable. Please check the backend setup.", true);
        return;
      }

      if (!API.isSignedIn()) {
        showStatus("Please log in before loading your saved shortlist.", true);
        return;
      }

      loadButton.disabled = true;
      showStatus("Loading your saved shortlist...");

      try {
        const response = await API.getRecords("shortlist");
        const records = response.records || [];

        const latest = records.find(record =>
          record.title === "Career Comparison Shortlist" &&
          Array.isArray(record.data?.careers)
        );

        if (!latest) {
          showStatus("No saved career comparison shortlist was found.", true);
          return;
        }

        const savedNames = new Set(
          latest.data.careers.map(career => career.name)
        );

        selected.clear();

        careers.forEach(career => {
          if (savedNames.has(career.name)) {
            selected.add(career.id);
          }
        });

        updateCheckboxes();
        renderSlots();

        showStatus("Your latest saved career shortlist has been loaded.");
      } catch (error) {
        showStatus(error.message || "Could not load your saved shortlist.", true);
      } finally {
        loadButton.disabled = false;
      }
    });

    renderSlots();
    console.log("PathPilot Career Comparison initialized.");
  });
})();
