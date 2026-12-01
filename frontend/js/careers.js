
(() => {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const API = window.PathPilotAPI;
    const cards = [...document.querySelectorAll(".career-card")];
    const searchInput = document.querySelector(".search-input");
    const searchButton = document.querySelector(".search-btn");
    const filterChips = [...document.querySelectorAll(".filter-chip")];
    const careerGrid = document.querySelector(".career-grid");

    if (!cards.length || !searchInput || !careerGrid) {
      console.error("Career Explorer: required HTML elements not found.");
      return;
    }

    const categoryMap = {
      "all careers": "all",
      "technology": ["technology", "security"],
      "artificial intelligence": ["ai", "data"],
      "business": ["business"],
      "design": ["design"],
      "science": ["science"],
      "engineering": ["engineering"]
    };

    const careers = cards.map(card => ({
      id: card.id,
      name: card.querySelector("h3")?.textContent.trim() || "",
      category: card.querySelector(".career-label")?.textContent.trim() || "",
      description: card.querySelector("p")?.textContent.trim() || "",
      role: card.querySelector(".role-text")?.textContent.trim() || "",
      skills: [...card.querySelectorAll(".skill-list span")]
        .map(skill => skill.textContent.trim())
    }));

    const selected = new Set();
    let activeCategory = "all";

    const actions = document.createElement("div");
    actions.className = "career-shortlist-actions";
    actions.style.cssText =
      "display:flex;flex-wrap:wrap;gap:12px;margin:22px 0;align-items:center;";

    actions.innerHTML = `
      <button type="button" class="search-btn" id="save-career-explorer">
        Save My Careers
      </button>
      <button type="button" class="search-btn" id="load-career-explorer">
        Load Saved Careers
      </button>
      <span id="career-selection-count" aria-live="polite">
        0 careers selected
      </span>
    `;

    const filterList = document.querySelector(".filter-list");
    if (filterList) {
      filterList.insertAdjacentElement("afterend", actions);
    } else {
      careerGrid.insertAdjacentElement("beforebegin", actions);
    }

    const status = document.createElement("p");
    status.id = "career-explorer-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.style.cssText =
      "min-height:22px;margin:8px 0;color:#bdb5ff;font-size:14px;";

    actions.insertAdjacentElement("afterend", status);

    const saveButton = document.querySelector("#save-career-explorer");
    const loadButton = document.querySelector("#load-career-explorer");
    const count = document.querySelector("#career-selection-count");

    // Add a shortlist checkbox to every existing career card.
    cards.forEach((card, index) => {
      const wrapper = document.createElement("label");
      wrapper.style.cssText =
        "display:flex;align-items:center;gap:8px;margin-top:16px;cursor:pointer;font-size:14px;";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "career-shortlist-checkbox";
      checkbox.value = careers[index].id;
      checkbox.setAttribute(
        "aria-label",
        `Add ${careers[index].name} to my shortlist`
      );

      checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
          selected.add(careers[index].id);
        } else {
          selected.delete(careers[index].id);
        }

        updateCount();
      });

      const labelText = document.createElement("span");
      labelText.textContent = "Add to my shortlist";

      wrapper.append(checkbox, labelText);
      card.appendChild(wrapper);
    });

    function showStatus(message, error = false) {
      status.textContent = message;
      status.style.color = error ? "#ff9b9b" : "#bdb5ff";
    }

    function updateCount() {
      count.textContent =
        `${selected.size} career${selected.size === 1 ? "" : "s"} selected`;
    }

    function applyFilters() {
      const query = searchInput.value.trim().toLowerCase();

      cards.forEach((card, index) => {
        const career = careers[index];

        const searchableText = [
          career.name,
          career.category,
          career.description,
          career.role,
          ...career.skills
        ].join(" ").toLowerCase();

        const matchesSearch = !query || card.textContent.toLowerCase().includes(query);

        const categoryIds = categoryMap[activeCategory];
        const matchesCategory =
          activeCategory === "all" ||
          categoryIds?.includes(career.id);

        card.style.display = (matchesSearch && matchesCategory) ? "" : "none";
      });

      const visible = cards.filter(card => !card.hidden).length;

      showStatus(
        visible
          ? `${visible} career option(s) found.`
          : "No careers found. Try another search or category."
      );
    }

    searchButton?.addEventListener("click", applyFilters);

    searchInput.addEventListener("input", applyFilters);

    searchInput.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        applyFilters();
      }
    });

    filterChips.forEach(chip => {
      chip.addEventListener("click", event => {
        event.preventDefault();

        activeCategory = chip.textContent.trim().toLowerCase();

        if (!categoryMap[activeCategory]) {
          activeCategory = "all";
        }

        filterChips.forEach(item => item.classList.remove("active"));
        chip.classList.add("active");

        applyFilters();
      });
    });

    saveButton.addEventListener("click", async () => {
      if (!API || typeof API.saveRecord !== "function") {
        showStatus("Backend API is unavailable.", true);
        return;
      }

      if (!API.isSignedIn()) {
        showStatus("Please log in before saving your careers.", true);
        return;
      }

      const chosen = careers.filter(career => selected.has(career.id));

      if (!chosen.length) {
        showStatus("Select at least one career before saving.", true);
        return;
      }

      saveButton.disabled = true;
      showStatus("Saving your career shortlist...");

      try {
        await API.saveRecord(
          "shortlist",
          "Career Explorer Shortlist",
          {
            careers: chosen,
            savedAt: new Date().toISOString()
          }
        );

        showStatus("Your career shortlist was saved successfully.");
      } catch (error) {
        showStatus(error.message || "Could not save your shortlist.", true);
      } finally {
        saveButton.disabled = false;
      }
    });

    loadButton.addEventListener("click", async () => {
      if (!API || typeof API.getRecords !== "function") {
        showStatus("Backend API is unavailable.", true);
        return;
      }

      if (!API.isSignedIn()) {
        showStatus("Please log in before loading saved careers.", true);
        return;
      }

      loadButton.disabled = true;
      showStatus("Loading your saved careers...");

      try {
        const response = await API.getRecords("shortlist");
        const records = response.records || [];

        const latest = records.find(record =>
          record.title === "Career Explorer Shortlist" &&
          Array.isArray(record.data?.careers)
        );

        if (!latest) {
          showStatus("No saved Career Explorer shortlist was found.", true);
          return;
        }

        const savedIds = new Set(
          latest.data.careers.map(career => career.id)
        );

        selected.clear();

        careers.forEach(career => {
          if (savedIds.has(career.id)) {
            selected.add(career.id);
          }
        });

        cards.forEach((card, index) => {
          const checkbox = card.querySelector(
            ".career-shortlist-checkbox"
          );

          if (checkbox) {
            checkbox.checked = selected.has(careers[index].id);
          }
        });

        updateCount();
        showStatus("Your saved career shortlist was loaded successfully.");
      } catch (error) {
        showStatus(error.message || "Could not load saved careers.", true);
      } finally {
        loadButton.disabled = false;
      }
    });

    applyFilters();
    updateCount();

    console.log("PathPilot Career Explorer initialized.");
  });
})();
