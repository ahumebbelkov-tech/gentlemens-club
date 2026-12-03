
document.addEventListener("DOMContentLoaded", () => {

    // МОБІЛЬНЕ МЕНЮ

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
            const isOpen = nav.classList.toggle("active");

            menuButton.textContent = isOpen ? "✕" : "☰";
            menuButton.setAttribute(
                "aria-expanded",
                String(isOpen)
            );
        });

        nav.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                nav.classList.remove("active");
                menuButton.textContent = "☰";
                menuButton.setAttribute("aria-expanded", "false");
            });
        });
    }

    // ФОРМА ЗАПИСУ

    const booking = document.querySelector("#booking");

    if (booking) {
        booking.innerHTML = `
            <div class="booking-content">

                <p class="eyebrow">ТВІЙ НАСТУПНИЙ ВІЗИТ</p>

                <h2>ОНЛАЙН-ЗАПИС</h2>

                <p class="booking-description">
                    Обери послугу та залиш свої контактні дані.
                </p>

                <form id="booking-form" class="booking-form">

                    <label for="client-name">
                        Твоє ім'я
                    </label>

                    <input
                        type="text"
                        id="client-name"
                        placeholder="Введи своє ім'я"
                        required
                        minlength="2"
                        maxlength="60"
                    >

                    <label for="client-phone">
                        Номер телефону
                    </label>

                    <input
                        type="tel"
                        id="client-phone"
                        placeholder="+380 00 000 00 00"
                        required
                        pattern="[+0-9() -]{10,20}"
                        title="Введи коректний номер телефону"
                    >

                    <label for="service">
                        Обери послугу
                    </label>

                    <select id="service" required>
                        <option value="">Оберіть послугу</option>
                        <option value="Чоловіча стрижка">
                            Чоловіча стрижка — 600 ₴
                        </option>
                        <option value="Оформлення бороди">
                            Оформлення бороди — 350 ₴
                        </option>
                        <option value="Комплексний догляд">
                            Комплексний догляд — 850 ₴
                        </option>
                    </select>

                    <label for="booking-date">
                        Бажана дата
                    </label>

                    <input
                        type="date"
                        id="booking-date"
                        required
                    >

                    <button type="submit" class="primary-button">
                        НАДІСЛАТИ ЗАЯВКУ
                    </button>

                    <p
                        id="booking-message"
                        aria-live="polite"
                    ></p>

                </form>
            </div>
        `;

        const dateInput = document.querySelector("#booking-date");

        function getLocalDate() {
            const now = new Date();

            return new Date(
                now.getTime() - now.getTimezoneOffset() * 60000
            ).toISOString().split("T")[0];
        }

        dateInput.min = getLocalDate();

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

            const service = document
                .querySelector("#service")
                .value;

            const date = dateInput.value;

            message.textContent =
                `Дякуємо, ${name}! Демонстраційну заявку на послугу "${service}" на ${date} підготовлено.`;

            message.className = "success-message";

            form.reset();
            dateInput.min = getLocalDate();
        });
    }

    // АНІМАЦІЯ ПОЯВИ БЛОКІВ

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

        sections.forEach(section => {
            observer.observe(section);
        });

    } else {

        sections.forEach(section => {
            section.classList.add("visible");
        });

    }

});
