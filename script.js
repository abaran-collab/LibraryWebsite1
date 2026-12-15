"use strict";

/* ==========================================
   НАЛАШТУВАННЯ GOOGLE
========================================== */

const CONFIG = {
    booksCSV: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQRRG0jlujWggsYKy-sdmvIUBvITExxAACjY7KHJo7FHCCSjKXbA2skhQOoq6dQK-GETtLXvV15xIKP/pub?gid=0&single=true&output=csv",

    eventsCSV: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQRRG0jlujWggsYKy-sdmvIUBvITExxAACjY7KHJo7FHCCSjKXbA2skhQOoq6dQK-GETtLXvV15xIKP/pub?gid=6119733&single=true&output=csv",

    readersForm: "https://docs.google.com/forms/d/e/1FAIpQLSfyZJ4Mo436HuOJ_UP4l3Dv6zuhzUdaxpkkwv5MuhczHpzNJQ/formResponse",

    bookingsForm: "https://docs.google.com/forms/d/e/1FAIpQLSdMoaGyncdL3BLWHJzc7W2dMvEvAOIPkUv8vGI47DSPropL6g/formResponse",

    /*
       ВАЖЛИВО:
       Сюди потрібно вписати справжні entry-ідентифікатори
       полів із відповідних Google Форм.

       Приклад формату: "entry.123456789"

       Це лише приклад формату, а не справжній ID.

       Поки ідентифікатори не заповнені, відправлення
       відповідної форми буде заблоковане.
    */

 
const CONFIG = {
    booksCSV: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQRRG0jlujWggsYKy-sdmvIUBvITExxAACjY7KHJo7FHCCSjKXbA2skhQOoq6dQK-GETtLXvV15xIKP/pub?gid=0&single=true&output=csv",

    eventsCSV: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQRRG0jlujWggsYKy-sdmvIUBvITExxAACjY7KHJo7FHCCSjKXbA2skhQOoq6dQK-GETtLXvV15xIKP/pub?gid=6119733&single=true&output=csv",

    readersForm: "https://docs.google.com/forms/d/e/1FAIpQLSfyZJ4Mo436HuOJ_UP4l3Dv6zuhzUdaxpkkwv5MuhczHpzNJQ/formResponse",

    bookingsForm: "https://docs.google.com/forms/d/e/1FAIpQLSdMoaGyncdL3BLWHJzc7W2dMvEvAOIPkUv8vGI47DSPropL6g/formResponse",

    readerEntries: {
        ticket: "entry.323986981",
        name: "entry.402523174",
        className: "entry.1728462655",
        email: "entry.425728937"
    },

    bookingEntries: {
        bookId: "entry.1796869436",
        bookName: "entry.941393635",
        readerName: "entry.713000566",
        ticket: "entry.1382220516"
    }
};


/* ==========================================
   ДАНІ САЙТУ
========================================== */

let books = [];
let events = [];
let selectedBook = null;

const elements = {
    booksGrid: document.getElementById("booksGrid"),
    newBooksGrid: document.getElementById("newBooksGrid"),
    eventsGrid: document.getElementById("eventsGrid"),

    booksLoading: document.getElementById("booksLoading"),
    eventsLoading: document.getElementById("eventsLoading"),

    booksError: document.getElementById("booksError"),
    eventsError: document.getElementById("eventsError"),

    booksEmpty: document.getElementById("booksEmpty"),
    newBooksEmpty: document.getElementById("newBooksEmpty"),
    eventsEmpty: document.getElementById("eventsEmpty"),

    searchInput: document.getElementById("searchInput"),
    genreFilter: document.getElementById("genreFilter"),
    statusFilter: document.getElementById("statusFilter"),

    bookingModal: document.getElementById("bookingModal"),
    bookingForm: document.getElementById("bookingForm"),

    registrationForm: document.getElementById("registrationForm"),

    toast: document.getElementById("toast")
};


/* ==========================================
   ДОПОМІЖНІ ФУНКЦІЇ
========================================== */

function normalize(value) {
    return String(value ?? "").trim();
}

function normalizeHeader(value) {
    return normalize(value)
        .replace(/^\uFEFF/, "")
        .toLowerCase()
        .replace(/[\s_-]+/g, "");
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        elements.toast.classList.remove("show");
    }, 3500);
}

function showMessage(element, message, isError = false) {
    element.textContent = message;
    element.style.color = isError ? "#b44b43" : "#245747";
}

function isValidImageURL(value) {
    if (!value) return false;

    try {
        const url = new URL(value);

        return url.protocol === "https:" || url.protocol === "http:";
    } catch {
        return false;
    }
}

function getImageHTML(url, alt, className = "") {
    if (!isValidImageURL(url)) {
        return `<div class="book-cover-placeholder ${className}" aria-label="Обкладинка відсутня">▤</div>`;
    }

    return `
        <img
            src="${escapeHTML(url)}"
            alt="${escapeHTML(alt)}"
            loading="lazy"
            referrerpolicy="no-referrer"
            onerror="this.replaceWith(Object.assign(document.createElement('div'), {className:'book-cover-placeholder', textContent:'▤', ariaLabel:'Зображення недоступне'}))"
        >
    `;
}

function getValue(row, names) {
    for (const name of names) {
        const key = normalizeHeader(name);

        if (Object.prototype.hasOwnProperty.call(row, key)) {
            return normalize(row[key]);
        }
    }

    return "";
}

function normalizeStatus(value) {
    const status = normalize(value).toLowerCase();

    if (
        status.includes("заброн") ||
        status.includes("брон") ||
        status.includes("reserved")
    ) {
        return "reserved";
    }

    if (
        status.includes("віль") ||
        status.includes("доступ") ||
        status.includes("free")
    ) {
        return "free";
    }

    return "unknown";
}

function isNewBook(value) {
    const result = normalize(value).toLowerCase();

    return ["так", "yes", "true", "1"].includes(result);
}

function getErrorMessage(error) {
    if (error instanceof TypeError) {
        return "Помилка мережі. Перевір інтернет-з'єднання та доступність Google Таблиці.";
    }

    return error.message || "Сталася невідома помилка.";
}


/* ==========================================
   ПАРСЕР CSV
========================================== */

function parseCSV(text) {
    const rows = [];
    let row = [];
    let field = "";
    let insideQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const next = text[i + 1];

        if (char === '"') {
            if (insideQuotes && next === '"') {
                field += '"';
                i++;
            } else {
                insideQuotes = !insideQuotes;
            }
        } else if (char === "," && !insideQuotes) {
            row.push(field);
            field = "";
        } else if (
            (char === "\n" || char === "\r") &&
            !insideQuotes
        ) {
            if (char === "\r" && next === "\n") {
                i++;
            }

            row.push(field);

            if (row.some(cell => cell.trim() !== "")) {
                rows.push(row);
            }

            row = [];
            field = "";
        } else {
            field += char;
        }
    }

    row.push(field);

    if (row.some(cell => cell.trim() !== "")) {
        rows.push(row);
    }

    if (rows.length < 2) {
        return [];
    }

    const headers = rows[0].map(normalizeHeader);

    return rows.slice(1).map(values => {
        const result = {};

        headers.forEach((header, index) => {
            if (header) {
                result[header] = values[index] ?? "";
            }
        });

        return result;
    });
}


/* ==========================================
   ЗАВАНТАЖЕННЯ GOOGLE CSV
========================================== */

async function fetchCSV(url) {
    const response = await fetch(url, {
        method: "GET",
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error(`Google Таблиці повернули помилку HTTP ${response.status}.`);
    }

    const text = await response.text();

    if (
        text.trim().startsWith("<!DOCTYPE html") ||
        text.trim().startsWith("<html")
    ) {
        throw new Error("Замість CSV отримано HTML. Перевір публікацію аркуша Google Таблиці.");
    }

    if (!text.trim()) {
        throw new Error("Google Таблиця не містить даних.");
    }

    return parseCSV(text);
}


/* ==========================================
   ЗАВАНТАЖЕННЯ КНИГ
========================================== */

async function loadBooks() {
    elements.booksLoading.classList.remove("hidden");
    elements.booksError.classList.add("hidden");
    elements.booksGrid.innerHTML = "";
    elements.booksEmpty.classList.add("hidden");

    try {
        const rows = await fetchCSV(CONFIG.booksCSV);

        if (!rows.length) {
            throw new Error("У таблиці Books немає записів або відсутні заголовки.");
        }

        books = rows.map(row => ({
            id: getValue(row, ["ID"]),
            title: getValue(row, ["Назва"]),
            author: getValue(row, ["Автор"]),
            genre: getValue(row, ["Жанр"]),
            year: getValue(row, ["Рік"]),
            description: getValue(row, ["Опис"]),
            cover: getValue(row, ["URL_обкладинки", "URL обкладинки"]),
            status: normalizeStatus(getValue(row, ["Статус"])),
            isNew: isNewBook(getValue(row, ["Новинка"]))
        })).filter(book => book.id && book.title);

        if (!books.length) {
            throw new Error("Не знайдено книг із заповненими ID та назвами.");
        }

        populateGenreFilter();
        renderBooks();
        renderNewBooks();
        updateStatistics();

        elements.booksLoading.classList.add("hidden");

    } catch (error) {
        console.error("Помилка завантаження книг:", error);

        elements.booksLoading.classList.add("hidden");
        elements.booksError.classList.remove("hidden");

        showToast(getErrorMessage(error));
    }
}


/* ==========================================
   ФІЛЬТР ЖАНРІВ
========================================== */

function populateGenreFilter() {
    const genres = [
        ...new Set(
            books
                .map(book => book.genre)
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b, "uk"));

    elements.genreFilter.innerHTML = '<option value="">Усі жанри</option>';

    genres.forEach(genre => {
        const option = document.createElement("option");

        option.value = genre;
        option.textContent = genre;

        elements.genreFilter.appendChild(option);
    });
}


/* ==========================================
   КАРТКА КНИГИ
========================================== */

function createBookCard(book) {
    const isFree = book.status === "free";
    const isReserved = book.status === "reserved";

    const statusText = isFree
        ? "● Вільна"
        : isReserved
            ? "● Заброньована"
            : "● Статус невідомий";

    const statusClass = isFree
        ? "free"
        : "reserved";

    const card = document.createElement("article");

    card.className = "book-card";

    const cover = document.createElement("div");
    cover.className = "book-cover";

    cover.innerHTML = getImageHTML(book.cover, book.title);

    if (book.isNew) {
        const tag = document.createElement("span");
        tag.className = "book-tag new";
        tag.textContent = "НОВИНКА";
        cover.appendChild(tag);
    }

    const content = document.createElement("div");
    content.className = "book-content";

    const genre = document.createElement("span");
    genre.className = "book-genre";
    genre.textContent = book.genre || "Без жанру";

    const title = document.createElement("h3");
    title.className = "book-title";
    title.textContent = book.title;

    const author = document.createElement("p");
    author.className = "book-author";
    author.textContent = book.author || "Автор не вказаний";

    const year = document.createElement("p");
    year.className = "book-year";
    year.textContent = book.year ? `Рік видання: ${book.year}` : "";

    const description = document.createElement("p");
    description.className = "book-description";
    description.textContent = book.description || "Опис книги поки відсутній.";

    const footer = document.createElement("div");
    footer.className = "book-footer";

    const status = document.createElement("span");
    status.className = `book-status ${statusClass}`;
    status.textContent = statusText;

    const button = document.createElement("button");
    button.className = "book-reserve";
    button.textContent = isFree ? "Забронювати" : "Недоступна";
    button.disabled = !isFree || !book.id;

    if (isFree) {
        button.addEventListener("click", () => openBookingModal(book));
    }

    footer.append(status, button);

    content.append(genre, title, author, year, description, footer);

    card.append(cover, content);

    return card;
}


/* ==========================================
   ВІДОБРАЖЕННЯ КАТАЛОГУ
========================================== */

function renderBooks() {
    const query = normalize(elements.searchInput.value).toLowerCase();
    const genre = elements.genreFilter.value;
    const status = elements.statusFilter.value;

    const filteredBooks = books.filter(book => {
        const matchesSearch =
            book.title.toLowerCase().includes(query) ||
            book.author.toLowerCase().includes(query);

        const matchesGenre = !genre || book.genre === genre;

        const matchesStatus = !status || book.status === status;

        return matchesSearch && matchesGenre && matchesStatus;
    });

    elements.booksGrid.innerHTML = "";

    elements.booksEmpty.classList.toggle(
        "hidden",
        filteredBooks.length !== 0
    );

    filteredBooks.forEach(book => {
        elements.booksGrid.appendChild(createBookCard(book));
    });
}


/* ==========================================
   НОВИНКИ
========================================== */

function renderNewBooks() {
    const newBooks = books.filter(book => book.isNew);

    elements.newBooksGrid.innerHTML = "";

    elements.newBooksEmpty.classList.toggle(
        "hidden",
        newBooks.length !== 0
    );

    newBooks.forEach(book => {
        const card = document.createElement("article");
        card.className = "new-book-card";

        const cover = document.createElement("div");
        cover.className = "new-book-cover";
        cover.innerHTML = getImageHTML(book.cover, book.title);

        const info = document.createElement("div");
        info.className = "new-book-info";

        const genre = document.createElement("span");
        genre.className = "book-genre";
        genre.textContent = book.genre || "Новинка";

        const title = document.createElement("h3");
        title.className = "book-title";
        title.textContent = book.title;

        const author = document.createElement("p");
        author.className = "book-author";
        author.textContent = book.author || "Автор не вказаний";

        const description = document.createElement("p");
        description.className = "book-description";
        description.textContent = book.description || "Нове надходження бібліотеки.";

        info.append(genre, title, author, description);
        card.append(cover, info);

        elements.newBooksGrid.appendChild(card);
    });
}


/* ==========================================
   ЗАВАНТАЖЕННЯ ПОДІЙ
========================================== */

async function loadEvents() {
    elements.eventsLoading.classList.remove("hidden");
    elements.eventsError.classList.add("hidden");
    elements.eventsGrid.innerHTML = "";
    elements.eventsEmpty.classList.add("hidden");

    try {
        const rows = await fetchCSV(CONFIG.eventsCSV);

        events = rows.map(row => ({
            id: getValue(row, ["ID"]),
            title: getValue(row, ["Назва_події", "Назва події"]),
            date: getValue(row, ["Дата"]),
            time: getValue(row, ["Час"]),
            place: getValue(row, ["Місце", "Місце проведення"]),
            description: getValue(row, ["Опис"]),
            banner: getValue(row, ["URL_банера", "URL банера"])
        })).filter(event => event.title);

        renderEvents();
        updateStatistics();

        elements.eventsLoading.classList.add("hidden");

    } catch (error) {
        console.error("Помилка завантаження подій:", error);

        elements.eventsLoading.classList.add("hidden");
        elements.eventsError.classList.remove("hidden");

        showToast(getErrorMessage(error));
    }
}


/* ==========================================
   ВІДОБРАЖЕННЯ ПОДІЙ
========================================== */

function formatEventDate(value) {
    if (!value) return "Дата не вказана";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return new Intl.DateTimeFormat("uk-UA", {
        day: "numeric",
        month: "long",
        year: "numeric"
    }).format(date);
}

function renderEvents() {
    elements.eventsGrid.innerHTML = "";

    elements.eventsEmpty.classList.toggle(
        "hidden",
        events.length !== 0
    );

    events.forEach(event => {
        const card = document.createElement("article");
        card.className = "event-card";

        const image = document.createElement("div");
        image.className = "event-image";

        image.innerHTML = getImageHTML(event.banner, event.title);

        const content = document.createElement("div");
        content.className = "event-content";

        const date = document.createElement("span");
        date.className = "event-date";
        date.textContent = formatEventDate(event.date);

        const title = document.createElement("h3");
        title.className = "event-title";
        title.textContent = event.title;

        const description = document.createElement("p");
        description.className = "event-description";
        description.textContent = event.description || "Опис події відсутній.";

        const meta = document.createElement("div");
        meta.className = "event-meta";

        const time = document.createElement("span");
        time.textContent = `◷ ${event.time || "Час не вказаний"}`;

        const place = document.createElement("span");
        place.textContent = `⌖ ${event.place || "Місце не вказане"}`;

        meta.append(time, place);
        content.append(date, title, description, meta);
        card.append(image, content);

        elements.eventsGrid.appendChild(card);
    });
}


/* ==========================================
   СТАТИСТИКА
========================================== */

function updateStatistics() {
    document.getElementById("bookCount").textContent =
        books.length || 0;

    document.getElementById("newBookCount").textContent =
        books.filter(book => book.isNew).length;

    document.getElementById("eventCount").textContent =
        events.length;
}


/* ==========================================
   ФІЛЬТРИ
========================================== */

elements.searchInput.addEventListener("input", renderBooks);
elements.genreFilter.addEventListener("change", renderBooks);
elements.statusFilter.addEventListener("change", renderBooks);

document.getElementById("resetFilters").addEventListener("click", () => {
    elements.searchInput.value = "";
    elements.genreFilter.value = "";
    elements.statusFilter.value = "";

    renderBooks();
});

document.getElementById("retryBooks").addEventListener("click", loadBooks);
document.getElementById("retryEvents").addEventListener("click", loadEvents);


/* ==========================================
   МОБІЛЬНЕ МЕНЮ
========================================== */

const menuToggle = document.getElementById("menuToggle");
const navigation = document.getElementById("navigation");

menuToggle.addEventListener("click", () => {
    const isOpen = navigation.classList.toggle("open");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
});

navigation.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        navigation.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
    });
});


/* ==========================================
   GOOGLE FORMS: ПЕРЕВІРКА ENTRY ID
========================================== */

function validateEntryConfiguration(entries) {
    const values = Object.values(entries);

    return values.every(value =>
        /^entry\.\d+$/.test(normalize(value))
    );
}


/* ==========================================
   ВІДПРАВЛЕННЯ GOOGLE FORMS
========================================== */

function submitGoogleForm(formURL, entries, values) {
    if (!validateEntryConfiguration(entries)) {
        throw new Error(
            "Google Форма ще не налаштована. Потрібно додати справжні entry-ідентифікатори всіх її полів у CONFIG."
        );
    }

    const form = document.createElement("form");

    form.method = "POST";
    form.action = formURL;
    form.target = "googleFormsFrame";
    form.acceptCharset = "UTF-8";
    form.className = "hidden";

    Object.entries(values).forEach(([key, value]) => {
        const input = document.createElement("input");

        input.type = "hidden";
        input.name = entries[key];
        input.value = String(value ?? "");

        form.appendChild(input);
    });

    document.body.appendChild(form);

    try {
        form.submit();
    } finally {
        setTimeout(() => form.remove(), 1000);
    }
}


/* ==========================================
   УНІКАЛЬНИЙ НОМЕР КВИТКА
========================================== */

function generateTicketNumber() {
    const randomValues = new Uint32Array(1);

    crypto.getRandomValues(randomValues);

    const randomNumber = String(
        randomValues[0] % 1000000
    ).padStart(6, "0");

    const year = new Date().getFullYear();

    return `LIB-${year}-${randomNumber}`;
}


/* ==========================================
   СТВОРЕННЯ ЕЛЕКТРОННОГО КВИТКА
========================================== */

let currentTicket = null;

function createTicket(data) {
    currentTicket = data;

    document.getElementById("ticketName").textContent = data.name;
    document.getElementById("ticketClass").textContent = data.className;
    document.getElementById("ticketNumber").textContent = data.number;

    const qrContainer = document.getElementById("ticketQR");

    qrContainer.innerHTML = "";

    if (typeof QRCode === "undefined") {
        document.getElementById("ticketStatus").textContent =
            "Бібліотека QRCode.js недоступна. Перевір підключення до інтернету.";

        return;
    }

    new QRCode(qrContainer, {
        text: data.number,
        width: 85,
        height: 85,
        colorDark: "#173d32",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });

    const section = document.getElementById("ticketSection");

    section.classList.remove("hidden");

    section.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


/* ==========================================
   РЕЄСТРАЦІЯ ЧИТАЧА
========================================== */

elements.registrationForm.addEventListener("submit", event => {
    event.preventDefault();

    const message = document.getElementById("registrationMessage");

    const name = normalize(
        document.getElementById("readerName").value
    );

    const className = normalize(
        document.getElementById("readerClass").value
    );

    const email = normalize(
        document.getElementById("readerEmail").value
    );

    if (name.length < 5) {
        showMessage(message, "Введи повне ПІБ.", true);
        return;
    }

    if (!/^[0-9]{1,2}\s*[-А-Яа-яІіЇїЄєA-Za-z]{1,5}$/u.test(className)) {
        showMessage(message, "Вкажи клас у форматі 11-А або 9.", true);
        return;
    }

    if (!elements.registrationForm.reportValidity()) {
        return;
    }

    if (!validateEntryConfiguration(CONFIG.readerEntries)) {
        showMessage(
            message,
            "Реєстрацію поки не відправлено. Спочатку налаштуй справжні entry-ідентифікатори Google Форми в CONFIG.readerEntries.",
            true
        );

        return;
    }

    const ticketNumber = generateTicketNumber();

    const reader = {
        number: ticketNumber,
        name,
        className,
        email
    };

    try {
        submitGoogleForm(
            CONFIG.readersForm,
            CONFIG.readerEntries,
            {
                ticket: ticketNumber,
                name,
                className,
                email
            }
        );

        createTicket(reader);

        showMessage(
            message,
            "Запит передано Google Forms. Сайт не може перевірити відповідь Google через обмеження браузера. Переконайся, що форма прийняла відповідь."
        );

        document.getElementById("ticketStatus").textContent =
            "Номер квитка створено. Запит передано Google Forms, але його остаточне прийняття не підтверджене сайтом.";

        showToast("Запит реєстрації передано.");

    } catch (error) {
        showMessage(message, error.message, true);
    }
});


/* ==========================================
   ЗАВАНТАЖЕННЯ КВИТКА У PNG
========================================== */

document.getElementById("downloadTicket").addEventListener("click", async () => {
    const card = document.getElementById("ticketCard");
    const button = document.getElementById("downloadTicket");

    if (!currentTicket) {
        showToast("Спочатку створи читацький квиток.");
        return;
    }

    if (typeof html2canvas === "undefined") {
        showToast("Не вдалося завантажити бібліотеку створення PNG.");
        return;
    }

    button.disabled = true;
    button.textContent = "Створення PNG...";

    try {
        await new Promise(resolve => setTimeout(resolve, 400));

        const canvas = await html2canvas(card, {
            scale: 3,
            backgroundColor: "#ffffff",
            useCORS: true,
            logging: false
        });

        const link = document.createElement("a");

        link.download = `Library-ticket-${currentTicket.number}.png`;
        link.href = canvas.toDataURL("image/png");

        link.click();

        showToast("Квиток збережено у PNG.");

    } catch (error) {
        console.error("Помилка створення PNG:", error);

        showToast("Не вдалося створити PNG. Спробуй ще раз.");
    } finally {
        button.disabled = false;
        button.textContent = "Завантажити квиток PNG ↓";
    }
});


/* ==========================================
   ВІДКРИТТЯ БРОНЮВАННЯ
========================================== */

function openBookingModal(book) {
    if (!book || book.status !== "free") {
        showToast("Ця книга недоступна для бронювання.");
        return;
    }

    selectedBook = book;

    document.getElementById("bookingBookId").value = book.id;
    document.getElementById("bookingBookName").value = book.title;

    document.getElementById("bookingReaderName").value = "";
    document.getElementById("bookingTicket").value = "";

    document.getElementById("bookingMessage").textContent = "";

    elements.bookingModal.classList.remove("hidden");

    document.body.style.overflow = "hidden";

    document.getElementById("bookingReaderName").focus();
}

function closeBookingModal() {
    elements.bookingModal.classList.add("hidden");

    document.body.style.overflow = "";

    selectedBook = null;
}

document.getElementById("closeBooking").addEventListener("click", closeBookingModal);

elements.bookingModal.addEventListener("click", event => {
    if (event.target === elements.bookingModal) {
        closeBookingModal();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !elements.bookingModal.classList.contains("hidden")) {
        closeBookingModal();
    }
});


/* ==========================================
   БРОНЮВАННЯ КНИГИ
========================================== */

elements.bookingForm.addEventListener("submit", event => {
    event.preventDefault();

    const message = document.getElementById("bookingMessage");

    if (!selectedBook) {
        showMessage(message, "Не вибрано книгу.", true);
        return;
    }

    const currentBook = books.find(
        book => book.id === selectedBook.id
    );

    if (!currentBook || currentBook.status !== "free") {
        showMessage(
            message,
            "Книга більше не позначена як вільна. Онови каталог.",
            true
        );

        return;
    }

    const readerName = normalize(
        document.getElementById("bookingReaderName").value
    );

    const ticket = normalize(
        document.getElementById("bookingTicket").value
    );

    if (readerName.length < 5 || ticket.length < 3) {
        showMessage(
            message,
            "Перевір правильність ПІБ та номера читацького квитка.",
            true
        );

        return;
    }

    if (!validateEntryConfiguration(CONFIG.bookingEntries)) {
        showMessage(
            message,
            "Бронювання не відправлено. Спочатку додай справжні entry-ідентифікатори Google Форми в CONFIG.bookingEntries.",
            true
        );

        return;
    }

    try {
        submitGoogleForm(
            CONFIG.bookingsForm,
            CONFIG.bookingEntries,
            {
                bookId: currentBook.id,
                bookName: currentBook.title,
                readerName,
                ticket
            }
        );

        showMessage(
            message,
            "Запит передано Google Forms. Це ще не підтвердження бронювання: перевір, чи з'явилася відповідь у таблиці бронювань."
        );

        showToast("Запит бронювання передано.");

        elements.bookingForm.querySelector("button[type='submit']").disabled = true;
        elements.bookingForm.querySelector("button[type='submit']").textContent = "Запит передано";

    } catch (error) {
        showMessage(message, error.message, true);
    }
});


/* ==========================================
   ІНІЦІАЛІЗАЦІЯ
========================================== */

async function initializeWebsite() {
    await Promise.allSettled([
        loadBooks(),
        loadEvents()
    ]);
}

initializeWebsite();
