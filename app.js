
document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // CONFIGURATION
    // =====================================

    const API = "/api";

    const services = [
        {
            id: "haircut",
            name: "Чоловіча стрижка",
            description: "Стиль та точність у кожному русі",
            price: 600
        },
        {
            id: "beard",
            name: "Оформлення бороди",
            description: "Догляд та ідеальна форма",
            price: 350
        },
        {
            id: "combo",
            name: "Комплексний догляд",
            description: "Стрижка та оформлення бороди",
            price: 850
        }
    ];

    const times = [
        "09:00", "10:00", "11:00",
        "12:00", "13:00", "14:00",
        "15:00", "16:00", "17:00",
        "18:00", "19:00"
    ];

    const monthNames = [
        "Січень", "Лютий", "Березень",
        "Квітень", "Травень", "Червень",
        "Липень", "Серпень", "Вересень",
        "Жовтень", "Листопад", "Грудень"
    ];

    // =====================================
    // HELPERS
    // =====================================

    function getDateKey(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function localToday() {
        const now = new Date();

        return new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );
    }

    function sameDate(a, b) {
        return Boolean(
            a &&
            b &&
            a.getFullYear() === b.getFullYear() &&
            a.getMonth() === b.getMonth() &&
            a.getDate() === b.getDate()
        );
    }

    function formatDate(date) {
        return new Intl.DateTimeFormat("uk-UA", {
            day: "numeric",
            month: "long",
            year: "numeric"
        }).format(date);
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    // =====================================
    // STATE
    // =====================================

    const state = {
        service: null,
        date: null,
        time: null,

        bookedTimes: new Set(),
        blockedTimes: new Set(),

        dayBlocked: false,
        dayBlockReason: "",

        availabilityStatus: "idle",
        availabilityRequest: 0,
        availabilityDateKey: null,

        submitting: false,

        month: new Date(
            new Date().getFullYear(),
            new Date().getMonth(),
            1
        )
    };

    function isClosed(date) {
        return Boolean(
            date &&
            state.availabilityDateKey === getDateKey(date) &&
            state.dayBlocked
        );
    }

    function isUnavailable(time) {
        return (
            state.bookedTimes.has(time) ||
            state.blockedTimes.has(time)
        );
    }

    // =====================================
    // MESSAGES
    // =====================================

    const message = document.querySelector("#booking-message");

    function showMessage(text, type) {
        if (!message) return;

        message.textContent = text;
        message.className = `booking-message ${type}`;
    }

    // =====================================
    // AVAILABILITY API
    // =====================================

    async function loadAvailability(date) {
        if (!date) return;

        const dateKey = getDateKey(date);
        const requestId = ++state.availabilityRequest;

        state.availabilityDateKey = dateKey;
        state.availabilityStatus = "loading";

        state.bookedTimes = new Set();
        state.blockedTimes = new Set();

        state.dayBlocked = false;
        state.dayBlockReason = "";

        state.time = null;

        renderCalendar();
        renderTimes();

        try {
            const response = await fetch(
                `${API}/availability?date=${encodeURIComponent(dateKey)}`,
                {
                    cache: "no-store",
                    headers: {
                        "Accept": "application/json"
                    }
                }
            );

            const result = await response.json();

            if (requestId !== state.availabilityRequest) return;

            if (!response.ok || result.success !== true) {
                throw new Error(result.error || "API error");
            }

            state.bookedTimes = new Set(
                Array.isArray(result.bookedTimes)
                    ? result.bookedTimes
                    : []
            );

            state.blockedTimes = new Set(
                Array.isArray(result.blockedTimes)
                    ? result.blockedTimes
                    : []
            );

            state.dayBlocked = result.dayBlocked === true;

            state.dayBlockReason =
                typeof result.dayBlockReason === "string"
                    ? result.dayBlockReason
                    : "";

            state.availabilityStatus = "loaded";

            // Если выбранное время стало недоступным,
            // сбрасываем выбор.
            if (state.time && isUnavailable(state.time)) {
                state.time = null;
            }

            renderCalendar();
            renderTimes();

        } catch (error) {
            if (requestId !== state.availabilityRequest) return;

            console.error("Availability error:", error);

            state.availabilityStatus = "error";

            renderCalendar();
            renderTimes();
        }
    }

    // =====================================
    // MOBILE NAVIGATION
    // =====================================

    const menuButton = document.querySelector("#menu-toggle");
    const navigation = document.querySelector("#navigation");

    if (menuButton && navigation) {

        menuButton.addEventListener("click", () => {
            const opened = navigation.classList.toggle("active");

            menuButton.textContent = opened ? "✕" : "☰";

            menuButton.setAttribute(
                "aria-expanded",
                String(opened)
            );
        });

        navigation.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                navigation.classList.remove("active");
                menuButton.textContent = "☰";

                menuButton.setAttribute(
                    "aria-expanded",
                    "false"
                );
            });
        });

        document.addEventListener("click", event => {
            if (
                !event.target.closest(".header") &&
                navigation.classList.contains("active")
            ) {
                navigation.classList.remove("active");
                menuButton.textContent = "☰";

                menuButton.setAttribute(
                    "aria-expanded",
                    "false"
                );
            }
        });
    }

    // =====================================
    // SERVICE SELECT
    // =====================================

    const serviceTrigger = document.querySelector("#service-trigger");
    const serviceOptions = document.querySelector("#service-options");
    const serviceSelected = document.querySelector("#service-selected");

    function closeServiceMenu() {
        if (!serviceOptions || !serviceTrigger) return;

        serviceOptions.hidden = true;
        serviceTrigger.classList.remove("is-open");

        serviceTrigger.setAttribute("aria-expanded", "false");
    }

    function openServiceMenu() {
        if (!serviceOptions || !serviceTrigger) return;

        serviceOptions.hidden = false;
        serviceTrigger.classList.add("is-open");

        serviceTrigger.setAttribute("aria-expanded", "true");
    }

    if (serviceTrigger && serviceOptions && serviceSelected) {

        serviceOptions.innerHTML = services.map(service => `
            <button
                type="button"
                class="service-option"
                data-service="${service.id}"
            >
                <span class="service-option-info">
                    <strong>${escapeHTML(service.name)}</strong>
                    <small>${escapeHTML(service.description)}</small>
                </span>

                <span class="service-option-price">
                    ${service.price} ₴
                </span>
            </button>
        `).join("");

        serviceTrigger.addEventListener("click", () => {
            serviceOptions.hidden
                ? openServiceMenu()
                : closeServiceMenu();
        });

        serviceOptions.querySelectorAll(".service-option").forEach(button => {
            button.addEventListener("click", () => {

                state.service = services.find(
                    service => service.id === button.dataset.service
                );

                serviceSelected.textContent = state.service.name;
                serviceTrigger.classList.add("has-value");

                serviceOptions.querySelectorAll(".service-option").forEach(item => {
                    item.classList.toggle("selected", item === button);
                });

                closeServiceMenu();
            });
        });

        document.addEventListener("click", event => {
            if (!event.target.closest("#service-select")) {
                closeServiceMenu();
            }
        });
    }

    // =====================================
    // CALENDAR
    // =====================================

    const calendarDays = document.querySelector("#calendar-days");
    const calendarMonth = document.querySelector("#calendar-month");
    const selectedDateLabel = document.querySelector("#selected-date-label");

    const prevMonth = document.querySelector("#prev-month");
    const nextMonth = document.querySelector("#next-month");

    function renderCalendar() {
        if (!calendarDays || !calendarMonth) return;

        const year = state.month.getFullYear();
        const month = state.month.getMonth();

        calendarMonth.textContent = `${monthNames[month]} ${year}`;
        calendarDays.innerHTML = "";

        const firstDay = new Date(year, month, 1);
        const offset = (firstDay.getDay() + 6) % 7;

        const daysCount = new Date(year, month + 1, 0).getDate();

        for (let i = 0; i < offset; i++) {
            const empty = document.createElement("span");
            empty.className = "calendar-empty";
            calendarDays.appendChild(empty);
        }

        for (let day = 1; day <= daysCount; day++) {

            const date = new Date(year, month, day);
            const button = document.createElement("button");

            button.type = "button";
            button.className = "calendar-day";
            button.textContent = day;

            const isPast = date < localToday();
            const isToday = sameDate(date, localToday());
            const isSelected = sameDate(date, state.date);
            const dayIsClosed = isClosed(date);

            if (isPast || dayIsClosed) {
                button.disabled = true;
                button.classList.add("disabled");
            }

            if (isToday) button.classList.add("today");
            if (isSelected) button.classList.add("selected");

            if (dayIsClosed) {
                button.classList.add("closed");

                button.title = state.dayBlockReason
                    ? `Закрито: ${state.dayBlockReason}`
                    : "Цього дня барбершоп не працює";
            }

            button.setAttribute("aria-label", formatDate(date));
            button.setAttribute("aria-pressed", String(isSelected));

            button.addEventListener("click", () => {

                state.date = date;
                state.time = null;

                if (selectedDateLabel) {
                    selectedDateLabel.textContent = formatDate(date);
                    selectedDateLabel.classList.add("has-date");
                }

                loadAvailability(date);
            });

            calendarDays.appendChild(button);
        }

        const current = localToday();

        if (prevMonth) {
            prevMonth.disabled =
                year === current.getFullYear() &&
                month === current.getMonth();
        }
    }

    if (prevMonth) {
        prevMonth.addEventListener("click", () => {
            state.month = new Date(
                state.month.getFullYear(),
                state.month.getMonth() - 1,
                1
            );

            renderCalendar();
        });
    }

    if (nextMonth) {
        nextMonth.addEventListener("click", () => {
            state.month = new Date(
                state.month.getFullYear(),
                state.month.getMonth() + 1,
                1
            );

            renderCalendar();
        });
    }

    // =====================================
    // TIME SELECT
    // =====================================

    const timeGrid = document.querySelector("#time-grid");

    function renderTimes() {
        if (!timeGrid) return;

        timeGrid.innerHTML = "";

        if (!state.date) {
            timeGrid.innerHTML = `
                <p class="time-placeholder">
                    Спочатку обери дату в календарі
                </p>
            `;
            return;
        }

        if (state.availabilityStatus === "loading") {
            timeGrid.innerHTML = `
                <p class="time-placeholder">
                    Завантажуємо вільний час...
                </p>
            `;
            return;
        }

        if (state.availabilityStatus === "error") {
            timeGrid.innerHTML = `
                <p class="time-unavailable">
                    Не вдалося завантажити вільний час.
                    Спробуй оновити сторінку або обрати дату повторно.
                </p>
            `;
            return;
        }

        if (state.availabilityStatus !== "loaded") return;

        if (state.dayBlocked) {
            timeGrid.innerHTML = `
                <p class="time-unavailable">
                    ${state.dayBlockReason
                        ? `Цього дня барбершоп не працює. Причина: ${escapeHTML(state.dayBlockReason)}`
                        : "Цього дня барбершоп не працює. Обери іншу дату."
                    }
                </p>
            `;
            return;
        }

        const availableTimes = times.filter(
            time => !isUnavailable(time)
        );

        if (availableTimes.length === 0) {
            timeGrid.innerHTML = `
                <p class="time-unavailable">
                    На цю дату вільного часу немає.
                    Обери інший день.
                </p>
            `;
            return;
        }

        times.forEach(time => {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "time-option";
            button.textContent = time;

            const booked = state.bookedTimes.has(time);
            const blocked = state.blockedTimes.has(time);
            const selected = state.time === time;

            if (booked || blocked) {

                button.classList.add("occupied");
                button.disabled = true;

                button.title = booked
                    ? "Цей час уже зайнятий"
                    : "Цей час заблокований адміністратором";

                button.setAttribute(
                    "aria-label",
                    `${time}, ${booked ? "зайнято" : "заблоковано"}`
                );

            } else {

                button.classList.add("available");

                if (selected) {
                    button.classList.add("selected");
                }

                button.setAttribute(
                    "aria-pressed",
                    String(selected)
                );

                button.addEventListener("click", () => {
                    state.time = selected ? null : time;
                    renderTimes();
                });
            }

            timeGrid.appendChild(button);
        });

        const legend = document.createElement("div");

        legend.className = "time-legend";

        legend.innerHTML = `
            <span class="legend-item">
                <span class="legend-dot available-dot"></span>
                Вільно
            </span>

            <span class="legend-item">
                <span class="legend-dot occupied-dot"></span>
                Зайнято / заблоковано
            </span>

            <span class="legend-item">
                <span class="legend-dot selected-dot"></span>
                Обрано
            </span>
        `;

        timeGrid.appendChild(legend);
    }

    renderCalendar();
    renderTimes();

    // =====================================
    // BOOKING API
    // =====================================

    async function createBooking(data) {

        const response = await fetch(`${API}/bookings`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
            const error = new Error(
                result.error || "Не вдалося створити запис."
            );

            error.code = result.code || "UNKNOWN_ERROR";
            error.status = response.status;

            throw error;
        }

        return result;
    }

    // =====================================
    // BOOKING FORM
    // =====================================

    const form = document.querySelector("#booking-form");

    const submitButton = form
        ? form.querySelector('button[type="submit"]')
        : null;

    function setSubmitting(value) {
        state.submitting = value;

        if (submitButton) {
            submitButton.disabled = value;
            submitButton.textContent = value
                ? "Відправляємо..."
                : "Записатися";
        }
    }

    if (form) {

        form.addEventListener("submit", async event => {

            event.preventDefault();

            if (state.submitting) return;

            const nameInput = document.querySelector("#client-name");
            const phoneInput = document.querySelector("#client-phone");

            const name = nameInput
                ? nameInput.value.trim()
                : "";

            const phone = phoneInput
                ? phoneInput.value.trim()
                : "";

            const digits = phone.replace(/\D/g, "");

            if (name.length < 2 || name.length > 80) {
                showMessage(
                    "Введи ім'я від 2 до 80 символів.",
                    "error"
                );
                return;
            }

            if (digits.length < 10 || digits.length > 15) {
                showMessage(
                    "Перевір правильність номера телефону.",
                    "error"
                );
                return;
            }

            if (!state.service) {
                showMessage("Будь ласка, обери послугу.", "error");
                return;
            }

            if (!state.date || state.date < localToday()) {
                showMessage("Обери актуальну дату візиту.", "error");
                return;
            }

            if (state.availabilityStatus !== "loaded") {
                showMessage(
                    "Дочекайся завантаження вільного часу.",
                    "error"
                );
                return;
            }

            if (state.dayBlocked) {
                showMessage(
                    "Барбершоп цього дня не працює.",
                    "error"
                );
                return;
            }

            if (!state.time) {
                showMessage("Будь ласка, обери час візиту.", "error");
                return;
            }

            if (isUnavailable(state.time)) {
                state.time = null;
                renderTimes();

                showMessage(
                    "Цей час недоступний. Обери інший.",
                    "error"
                );
                return;
            }

            const selectedDate = state.date;
            const selectedTime = state.time;
            const selectedService = state.service;

            const bookingData = {
                client_name: name,
                client_phone: phone,
                service_id: selectedService.id,
                booking_date: getDateKey(selectedDate),
                booking_time: selectedTime
            };

            setSubmitting(true);

            showMessage(
                "Перевіряємо час та створюємо запис...",
                "success"
            );

            try {

                await createBooking(bookingData);

                state.bookedTimes.add(selectedTime);
                state.time = null;

                renderTimes();

                form.reset();

                state.service = null;

                if (serviceSelected) {
                    serviceSelected.textContent = "Оберіть послугу";
                }

                if (serviceTrigger) {
                    serviceTrigger.classList.remove("has-value");
                }

                if (serviceOptions) {
                    serviceOptions.querySelectorAll(".service-option").forEach(item => {
                        item.classList.remove("selected");
                    });
                }

                await loadAvailability(selectedDate);

                showMessage(
                    `Ваш запис збережено: ${selectedService.name}, ${formatDate(selectedDate)}, ${selectedTime}. Вартість: ${selectedService.price} ₴.`,
                    "success"
                );

            } catch (error) {

                console.error("Booking error:", error);

                if (
                    error.code === "SLOT_TAKEN" ||
                    error.code === "TIME_BLOCKED" ||
                    error.code === "DAY_BLOCKED" ||
                    error.status === 409
                ) {
                    showMessage(
                        error.message || "Цей час став недоступним. Обери інший.",
                        "error"
                    );

                } else {
                    showMessage(
                        error.message || "Не вдалося створити запис.",
                        "error"
                    );
                }

                await loadAvailability(selectedDate);

            } finally {
                setSubmitting(false);
            }
        });
    }

    // =====================================
    // AUTO REFRESH
    // =====================================

    setInterval(() => {

        if (
            state.date &&
            state.availabilityStatus !== "loading"
        ) {
            loadAvailability(state.date);
        }

    }, 30000);

    // =====================================
    // SCROLL REVEAL
    // =====================================

    const sections = document.querySelectorAll(".section");

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }

            });

        }, {
            threshold: 0.08
        });

        sections.forEach(section => {
            section.classList.add("reveal");
            observer.observe(section);
        });

    } else {

        sections.forEach(section => {
            section.classList.add("visible");
        });

    }

});
