document.addEventListener("DOMContentLoaded", () => {
    const API = window.PathPilotAPI;

    const form = document.querySelector(".goal-form");
    const reflection = document.getElementById("reflection");

    if (!form || !API) {
        console.error("Learning Planner: required form or API helper not found.");
        return;
    }

    const fields = {
        goal: document.getElementById("learning-goal"),
        targetRole: document.getElementById("target-role"),
        focusArea: document.getElementById("focus-area"),
        weeklyHours: document.getElementById("weekly-hours"),
        duration: document.getElementById("plan-duration"),
        successEvidence: document.getElementById("success-evidence")
    };

    const taskIds = [
        "task-one",
        "task-two",
        "task-three",
        "task-four",
        "task-five",
        "task-six"
    ];

    const habitCheckboxes = Array.from(
        document.querySelectorAll(".habit-grid input[type='checkbox']")
    );

    const controls = document.createElement("div");
    controls.className = "learning-plan-controls";
    controls.style.cssText = "display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;";

    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.className = "button";
    saveButton.textContent = "Save Learning Plan";

    const loadButton = document.createElement("button");
    loadButton.type = "button";
    loadButton.className = "button";
    loadButton.textContent = "Load Saved Plan";

    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.style.cssText = "width:100%;margin:8px 0 0;font-size:14px;";

    controls.append(saveButton, loadButton, status);
    form.appendChild(controls);

    function showStatus(message, isError = false) {
        status.textContent = message;
        status.style.color = isError ? "#d9534f" : "#159b83";
    }

    function collectPlan() {
        const values = {};

        for (const [key, element] of Object.entries(fields)) {
            values[key] = element ? element.value.trim() : "";
        }

        const tasks = {};
        taskIds.forEach(id => {
            const checkbox = document.getElementById(id);
            tasks[id] = checkbox ? checkbox.checked : false;
        });

        const habits = habitCheckboxes.map(checkbox => checkbox.checked);

        return {
            ...values,
            tasks,
            habits,
            reflection: reflection ? reflection.value : "",
            savedAt: new Date().toISOString()
        };
    }

    function validatePlan(data) {
        if (!data.goal) {
            showStatus("Please enter your primary learning goal.", true);
            fields.goal.focus();
            return false;
        }

        if (!data.targetRole) {
            showStatus("Please select your target career.", true);
            fields.targetRole.focus();
            return false;
        }

        if (!data.focusArea) {
            showStatus("Please select your learning focus.", true);
            fields.focusArea.focus();
            return false;
        }

        return true;
    }

    function applyPlan(data) {
        for (const [key, element] of Object.entries(fields)) {
            if (element && data[key] !== undefined) {
                element.value = data[key];
            }
        }

        if (data.tasks && typeof data.tasks === "object") {
            taskIds.forEach(id => {
                const checkbox = document.getElementById(id);
                if (checkbox && typeof data.tasks[id] === "boolean") {
                    checkbox.checked = data.tasks[id];
                }
            });
        }

        if (Array.isArray(data.habits)) {
            habitCheckboxes.forEach((checkbox, index) => {
                if (typeof data.habits[index] === "boolean") {
                    checkbox.checked = data.habits[index];
                }
            });
        }

        if (reflection && typeof data.reflection === "string") {
            reflection.value = data.reflection;
        }
    }

    form.addEventListener("submit", event => {
        event.preventDefault();

        const data = collectPlan();

        if (!validatePlan(data)) return;

        showStatus(
            "Preview: " + data.goal +
            " | Career: " + data.targetRole +
            " | Focus: " + data.focusArea +
            " | Duration: " + data.duration
        );
    });

    saveButton.addEventListener("click", async () => {
        if (!API.isSignedIn()) {
            showStatus("Please sign in before saving your learning plan.", true);
            return;
        }

        const data = collectPlan();

        if (!validatePlan(data)) return;

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {
            const result = await API.saveRecord(
                "learning-plan",
                data.goal,
                data
            );

            if (!result.success) {
                throw new Error(result.message || "Could not save the plan.");
            }

            showStatus("Your learning plan was saved successfully.");
        } catch (error) {
            showStatus(error.message || "Unable to save your learning plan.", true);
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "Save Learning Plan";
        }
    });

    loadButton.addEventListener("click", async () => {
        if (!API.isSignedIn()) {
            showStatus("Please sign in before loading your saved plans.", true);
            return;
        }

        loadButton.disabled = true;
        loadButton.textContent = "Loading...";

        try {
            const result = await API.getRecords("learning-plan");

            if (!result.success || !Array.isArray(result.records)) {
                throw new Error(result.message || "Could not load saved plans.");
            }

            if (result.records.length === 0) {
                showStatus("No saved learning plans were found.", true);
                return;
            }

            const latestPlan = result.records[0];
            applyPlan(latestPlan.data || {});

            showStatus("Your latest saved learning plan was loaded successfully.");
        } catch (error) {
            showStatus(error.message || "Unable to load your learning plan.", true);
        } finally {
            loadButton.disabled = false;
            loadButton.textContent = "Load Saved Plan";
        }
    });

    console.log("PathPilot Learning Planner integration loaded.");
});
