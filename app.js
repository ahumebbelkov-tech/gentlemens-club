
document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // CONFIGURATION
    // =====================================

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

    // Час роботи. Не змінюємо інтервали.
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
    // DEMO AVAILABILITY
    // =====================================

    // Тимчасові зайняті години для демонстрації.
    // Пізніше ці дані можна буде отримувати з бази даних.

    const demoOccupiedTimes = [
        "10:00",
        "13:00",
        "16:00"
    ];

    // Дати, коли барбершоп не працює.
    // Формат: YYYY-MM-DD
    const closedDates = new Set([]);

    function getDateKey(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function isOccupied(date, time) {
        if (!date) return false;

        return demoOccupiedTimes.includes(time);
    }

    function isClosed(date) {
        return closedDates.has(getDateKey(date));
    }

    // =====================================
    // STATE
    // =====================================

    const state = {
        service: null,
        date: null,
        time: null,
        month: new Date(
            new Date().getFullYear(),
            new Date().getMonth(),
            1
        )
    };

    function localToday() {
        const now = new Date();

        return new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );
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

                menuButton.setAttribute("aria-expanded", "false");

            });

        });

        document.addEventListener("click", event => {

            if (
                !event.target.closest(".header") &&
                navigation.classList.contains("active")
            ) {
                navigation.classList.remove("active");
                menuButton.textContent = "☰";
                menuButton.setAttribute("aria-expanded", "false");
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
                    <strong>${service.name}</strong>
                    <small>${service.description}</small>
                </span>

                <span class="service-option-price">
                    ${service.price} ₴
                </span>
            </button>
        `).join("");

        serviceTrigger.addEventListener("click", () => {

            if (serviceOptions.hidden) {
                openServiceMenu();
            } else {
                closeServiceMenu();
            }

        });

        serviceOptions.querySelectorAll(".service-option").forEach(button => {

            button.addEventListener("click", () => {

                state.service = services.find(
                    service => service.id === button.dataset.service
                );

                serviceSelected.textContent = state.service.name;

                serviceTrigger.classList.add("has-value");

                serviceOptions.querySelectorAll(".service-option").forEach(item => {

                    item.classList.toggle(
                        "selected",
                        item === button
                    );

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

    function sameDate(a, b) {

        return a &&
            b &&
            a.getFullYear() === b.getFullYear() &&
            a.getMonth() === b.getMonth() &&
            a.getDate() === b.getDate();

    }

    function formatDate(date) {

        return new Intl.DateTimeFormat("uk-UA", {
            day: "numeric",
            month: "long",
            year: "numeric"
        }).format(date);

    }

    function renderCalendar() {

        if (!calendarDays || !calendarMonth) return;

        const year = state.month.getFullYear();
        const month = state.month.getMonth();

        calendarMonth.textContent =
            `${monthNames[month]} ${year}`;

        calendarDays.innerHTML = "";

        const firstDay = new Date(year, month, 1);

        const offset = (firstDay.getDay() + 6) % 7;

        const daysCount = new Date(
            year,
            month + 1,
            0
        ).getDate();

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

            if (isToday) {
                button.classList.add("today");
            }

            if (isSelected) {
                button.classList.add("selected");
            }

            if (dayIsClosed) {
                button.classList.add("closed");
                button.title = "Цього дня барбершоп не працює";
            }

            button.setAttribute(
                "aria-label",
                formatDate(date)
            );

            button.setAttribute(
                "aria-pressed",
                String(isSelected)
            );

            button.addEventListener("click", () => {

                state.date = date;

                // Для нової дати час потрібно обрати повторно.
                state.time = null;

                if (selectedDateLabel) {
                    selectedDateLabel.textContent = formatDate(date);
                    selectedDateLabel.classList.add("has-date");
                }

                renderCalendar();
                renderTimes();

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

        if (isClosed(state.date)) {

            timeGrid.innerHTML = `
                <p class="time-unavailable">
                    Цього дня барбершоп не працює.
                    Обери іншу дату.
                </p>
            `;

            return;

        }

        const availableTimes = times.filter(time => {
            return !isOccupied(state.date, time);
        });

        if (availableTimes.length === 0) {

            timeGrid.innerHTML = `
                <p class="time-unavailable">
                    На жаль, на цю дату вільного часу немає.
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

            const occupied = isOccupied(state.date, time);
            const isSelected = state.time === time;

            if (occupied) {

                button.classList.add("occupied");
                button.disabled = true;

                button.setAttribute(
                    "aria-label",
                    `${time}, зайнято`
                );

                button.title = "Цей час уже зайнятий";

            } else {

                button.classList.add("available");

                if (isSelected) {
                    button.classList.add("selected");
                }

                button.setAttribute(
                    "aria-label",
                    `${time}, вільно`
                );

                button.setAttribute(
                    "aria-pressed",
                    String(isSelected)
                );

                button.addEventListener("click", () => {

                    state.time =
                        state.time === time ? null : time;

                    renderTimes();

                });

            }

            timeGrid.appendChild(button);

        });

        // Легенда статусів часу.
        const legend = document.createElement("div");

        legend.className = "time-legend";

        legend.innerHTML = `
            <span class="legend-item">
                <span class="legend-dot available-dot"></span>
                Вільно
            </span>

            <span class="legend-item">
                <span class="legend-dot occupied-dot"></span>
                Зайнято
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
    // FORM VALIDATION
    // =====================================

    const form = document.querySelector("#booking-form");
    const message = document.querySelector("#booking-message");

    function showMessage(text, type) {

        if (!message) return;

        message.textContent = text;

        message.className = `booking-message ${type}`;

    }

    if (form) {

        form.addEventListener("submit", event => {

            event.preventDefault();

            const nameInput = document.querySelector("#client-name");
            const phoneInput = document.querySelector("#client-phone");

            const name = nameInput ? nameInput.value.trim() : "";
            const phone = phoneInput ? phoneInput.value.trim() : "";

            if (name.length < 2) {

                showMessage(
                    "Введи своє ім'я (мінімум 2 символи).",
                    "error"
                );

                return;

            }

            const phoneDigits = phone.replace(/\D/g, "");

            if (
                phoneDigits.length < 10 ||
                phoneDigits.length > 15
            ) {

                showMessage(
                    "Перевір правильність номера телефону.",
                    "error"
                );

                return;

            }

            if (!state.service) {

                showMessage(
                    "Будь ласка, обери послугу.",
                    "error"
                );

                return;

            }

            if (!state.date || state.date < localToday()) {

                showMessage(
                    "Обери актуальну дату візиту.",
                    "error"
                );

                return;

            }

            if (isClosed(state.date)) {

                showMessage(
                    "Барбершоп цього дня не працює. Обери іншу дату.",
                    "error"
                );

                return;

            }

            if (!state.time) {

                showMessage(
                    "Будь ласка, обери час візиту.",
                    "error"
                );

                return;

            }

            // Повторна перевірка перед відправленням.
            if (isOccupied(state.date, state.time)) {

                state.time = null;

                renderTimes();

                showMessage(
                    "Цей час уже зайнятий. Обери інший.",
                    "error"
                );

                return;

            }

            const result = {
                name,
                phone,
                service: state.service.name,
                price: state.service.price,
                date: formatDate(state.date),
                time: state.time
            };

            showMessage(
                `Дякуємо, ${result.name}! Демонстраційну заявку підготовлено. ${result.service}, ${result.date}, ${result.time}. Вартість: ${result.price} ₴.`,
                "success"
            );

            console.log("DEMO BOOKING:", result);

        });

    }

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
