
document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // MOBILE NAVIGATION
    // =====================================

    const header = document.querySelector(".header");
    const nav = document.querySelector(".navigation");

    if (header && nav) {
        const menuButton = document.createElement("button");

        menuButton.className = "menu-toggle";
        menuButton.textContent = "☰";
        menuButton.setAttribute("aria-label", "Відкрити меню");
        menuButton.setAttribute("aria-expanded", "false");

        header.insertBefore(menuButton, nav);

        menuButton.addEventListener("click", () => {
            const opened = nav.classList.toggle("active");

            menuButton.textContent = opened ? "✕" : "☰";
            menuButton.setAttribute("aria-expanded", String(opened));
        });

        nav.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                nav.classList.remove("active");
                menuButton.textContent = "☰";
                menuButton.setAttribute("aria-expanded", "false");
            });
        });
    }

    // =====================================
    // BOOKING SYSTEM
    // =====================================

    const booking = document.querySelector("#booking");

    if (booking) {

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

        let selectedService = null;
        let selectedDate = null;

        const today = new Date();

        today.setHours(0, 0, 0, 0);

        let currentMonth = new Date(
            today.getFullYear(),
            today.getMonth(),
            1
        );

        const monthNames = [
            "Січень", "Лютий", "Березень",
            "Квітень", "Травень", "Червень",
            "Липень", "Серпень", "Вересень",
            "Жовтень", "Листопад", "Грудень"
        ];

        const weekdays = [
            "ПН", "ВТ", "СР", "ЧТ", "ПТ", "СБ", "НД"
        ];

        booking.innerHTML = `
            <div class="booking-content">

                <p class="eyebrow">ТВІЙ НАСТУПНИЙ ВІЗИТ</p>

                <h2>ОНЛАЙН-ЗАПИС</h2>

                <p class="booking-description">
                    Обери послугу та зручну дату візиту.
                </p>

                <form id="booking-form" class="booking-form">

                    <label for="client-name">Твоє ім'я</label>

                    <input
                        type="text"
                        id="client-name"
                        placeholder="Як тебе звати?"
                        minlength="2"
                        maxlength="60"
                        autocomplete="name"
                        required
                    >

                    <label for="client-phone">Номер телефону</label>

                    <input
                        type="tel"
                        id="client-phone"
                        placeholder="+380 00 000 00 00"
                        autocomplete="tel"
                        required
                    >

                    <label>Послуга</label>

                    <div class="custom-select" id="service-select">

                        <button
                            type="button"
                            class="select-trigger"
                            id="service-trigger"
                            aria-expanded="false"
                        >
                            <span id="service-selected">
                                Обери послугу
                            </span>

                            <span class="select-arrow">⌄</span>
                        </button>

                        <div
                            class="select-options"
                            id="service-options"
                            hidden
                        ></div>

                    </div>

                    <label>Дата візиту</label>

                    <div class="custom-calendar">

                        <div class="calendar-header">

                            <button
                                type="button"
                                id="prev-month"
                                aria-label="Попередній місяць"
                            >‹</button>

                            <div class="calendar-heading">
                                <strong id="calendar-month"></strong>
                                <span>ОБЕРИ ЗРУЧНИЙ ДЕНЬ</span>
                            </div>

                            <button
                                type="button"
                                id="next-month"
                                aria-label="Наступний місяць"
                            >›</button>

                        </div>

                        <div class="calendar-weekdays">
                            ${weekdays.map(day =>
                                `<span>${day}</span>`
                            ).join("")}
                        </div>

                        <div
                            class="calendar-days"
                            id="calendar-days"
                        ></div>

                        <div class="calendar-selected">
                            <span>ОБРАНА ДАТА</span>
                            <strong id="selected-date-label">
                                Дату ще не обрано
                            </strong>
                        </div>

                    </div>

                    <button
                        type="submit"
                        class="primary-button booking-submit"
                    >
                        ПІДТВЕРДИТИ ЗАПИС
                    </button>

                    <p
                        id="booking-message"
                        aria-live="polite"
                    ></p>

                </form>

            </div>
        `;

        // =====================================
        // CUSTOM SERVICE SELECT
        // =====================================

        const trigger = document.querySelector("#service-trigger");
        const options = document.querySelector("#service-options");
        const selectedLabel = document.querySelector("#service-selected");

        options.innerHTML = services.map(service => `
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

        function closeServiceMenu() {
            options.hidden = true;
            trigger.setAttribute("aria-expanded", "false");
            trigger.classList.remove("is-open");
        }

        trigger.addEventListener("click", () => {
            const opened = !options.hidden;

            options.hidden = opened;
            trigger.setAttribute("aria-expanded", String(!opened));
            trigger.classList.toggle("is-open", !opened);
        });

        options.querySelectorAll(".service-option").forEach(button => {

            button.addEventListener("click", () => {

                selectedService = services.find(
                    service => service.id === button.dataset.service
                );

                selectedLabel.textContent = selectedService.name;

                options.querySelectorAll(".service-option").forEach(item => {
                    item.classList.toggle("selected",
                        item === button
                    );
                });

                trigger.classList.add("has-value");

                closeServiceMenu();

            });

        });

        document.addEventListener("click", event => {

            if (!event.target.closest("#service-select")) {
                closeServiceMenu();
            }

        });

        // =====================================
        // CUSTOM CALENDAR
        // =====================================

        const calendarDays = document.querySelector("#calendar-days");
        const calendarMonth = document.querySelector("#calendar-month");
        const selectedDateLabel = document.querySelector("#selected-date-label");

        const previousButton = document.querySelector("#prev-month");
        const nextButton = document.querySelector("#next-month");

        function formatDate(date) {

            return new Intl.DateTimeFormat("uk-UA", {
                day: "numeric",
                month: "long",
                year: "numeric"
            }).format(date);

        }

        function sameDay(first, second) {

            return first &&
                second &&
                first.getFullYear() === second.getFullYear() &&
                first.getMonth() === second.getMonth() &&
                first.getDate() === second.getDate();

        }

        function renderCalendar() {

            const year = currentMonth.getFullYear();
            const month = currentMonth.getMonth();

            calendarMonth.textContent =
                `${monthNames[month]} ${year}`;

            calendarDays.innerHTML = "";

            const firstDay = new Date(year, month, 1);

            let offset = firstDay.getDay() - 1;

            if (offset < 0) offset = 6;

            const daysInMonth = new Date(
                year,
                month + 1,
                0
            ).getDate();

            for (let i = 0; i < offset; i++) {

                const empty = document.createElement("span");

                empty.className = "calendar-empty";

                calendarDays.appendChild(empty);

            }

            for (let day = 1; day <= daysInMonth; day++) {

                const date = new Date(year, month, day);

                const button = document.createElement("button");

                button.type = "button";
                button.className = "calendar-day";
                button.textContent = day;

                const isPast = date < today;
                const isSelected = sameDay(date, selectedDate);
                const isToday = sameDay(date, today);

                if (isPast) {
                    button.disabled = true;
                    button.classList.add("disabled");
                }

                if (isToday) {
                    button.classList.add("today");
                }

                if (isSelected) {
                    button.classList.add("selected");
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

                    selectedDate = date;

                    selectedDateLabel.textContent =
                        formatDate(date);

                    selectedDateLabel.classList.add("has-date");

                    renderCalendar();

                });

                calendarDays.appendChild(button);

            }

            const isCurrentMonth =
                year === today.getFullYear() &&
                month === today.getMonth();

            previousButton.disabled = isCurrentMonth;

        }

        previousButton.addEventListener("click", () => {

            currentMonth = new Date(
                currentMonth.getFullYear(),
                currentMonth.getMonth() - 1,
                1
            );

            renderCalendar();

        });

        nextButton.addEventListener("click", () => {

            currentMonth = new Date(
                currentMonth.getFullYear(),
                currentMonth.getMonth() + 1,
                1
            );

            renderCalendar();

        });

        renderCalendar();

        // =====================================
        // FORM VALIDATION
        // =====================================

        const form = document.querySelector("#booking-form");
        const message = document.querySelector("#booking-message");

        form.addEventListener("submit", event => {

            event.preventDefault();

            if (!form.reportValidity()) return;

            const name = document
                .querySelector("#client-name")
                .value.trim();

            const phone = document
                .querySelector("#client-phone")
                .value.trim();

            if (!selectedService) {

                message.textContent = "Будь ласка, обери послугу.";

                message.className = "error-message";

                return;

            }

            if (!selectedDate) {

                message.textContent = "Будь ласка, обери дату візиту.";

                message.className = "error-message";

                return;

            }

            if (selectedDate < today) {

                message.textContent =
                    "Обрана дата вже минула. Обери інший день.";

                message.className = "error-message";

                return;

            }

            const phoneDigits = phone.replace(/\D/g, "");

            if (phoneDigits.length < 10 || phoneDigits.length > 15) {

                message.textContent =
                    "Перевір правильність номера телефону.";

                message.className = "error-message";

                return;

            }

            message.textContent =
                `Дякуємо, ${name}! Твоя демонстраційна заявка підготовлена. Послуга: ${selectedService.name}. Дата: ${formatDate(selectedDate)}. Вартість: ${selectedService.price} ₴.`;

            message.className = "success-message";

        });

    }

    // =====================================
    // SCROLL ANIMATIONS
    // =====================================

    const sections = document.querySelectorAll(
        ".services, .about, .gallery, .team, .booking, .contact"
    );

    sections.forEach(section => {
        section.classList.add("reveal");
    });

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("visible");

                    observer.unobserve(entry.target);

                }

            });

        }, {
            threshold: 0.12
        });

        sections.forEach(section => observer.observe(section));

    } else {

        sections.forEach(section => {
            section.classList.add("visible");
        });

    }

});
