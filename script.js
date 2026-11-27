"use strict";

/*
  НАСТРОЙКА WHATSAPP:
  Когда появится реальный номер автосервиса, укажи его международным форматом
  без плюса и пробелов. Пример формата: 994501234567
  Пока строка пустая — сайт только формирует текст заявки и не отправляет его.
*/
const WHATSAPP_NUMBER = "";

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

function closeMenu() {
  if (!menuToggle || !navLinks) return;
  navLinks.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Открыть меню");
  menuToggle.textContent = "☰";
}

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
    menuToggle.textContent = isOpen ? "×" : "☰";
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      const wasOpen = menuToggle.getAttribute("aria-expanded") === "true";
      closeMenu();
      if (wasOpen) menuToggle.focus();
    }
  });
}

const bookingForm = document.getElementById("bookingForm");
const formResult = document.getElementById("formResult");
const yearElement = document.getElementById("currentYear");
if (yearElement) yearElement.textContent = String(new Date().getFullYear());

const fieldConfig = [
  { name: "name", inputId: "customerName", errorId: "nameError" },
  { name: "phone", inputId: "customerPhone", errorId: "phoneError" },
  { name: "car", inputId: "carModel", errorId: "carError" },
  { name: "service", inputId: "serviceType", errorId: "serviceError" }
];

function setFieldError(input, errorElement, message) {
  if (!input || !errorElement) return;
  input.setAttribute("aria-invalid", message ? "true" : "false");
  if (!message) input.removeAttribute("aria-invalid");
  errorElement.textContent = message;
}

function validateForm() {
  let firstInvalid = null;
  const values = {};

  for (const field of fieldConfig) {
    const input = document.getElementById(field.inputId);
    const errorElement = document.getElementById(field.errorId);
    if (!input || !errorElement) continue;

    const value = input.value.trim();
    let error = "";

    if (!value) {
      error = "Пожалуйста, заполни это поле.";
    } else if (field.name === "name" && value.length < 2) {
      error = "Имя должно содержать хотя бы 2 символа.";
    } else if (field.name === "car" && value.length < 2) {
      error = "Укажи марку и модель автомобиля.";
    } else if (field.name === "phone") {
      const digits = value.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) {
        error = "Проверь номер: должно быть от 7 до 15 цифр.";
      }
      values.phoneDigits = digits;
    }

    setFieldError(input, errorElement, error);
    if (error && !firstInvalid) firstInvalid = input;
    values[field.name] = value;
  }

  const messageField = document.getElementById("customerMessage");
  values.message = messageField ? messageField.value.trim() : "";
  return { valid: !firstInvalid, firstInvalid, values };
}

function buildRequestText(values) {
  return [
    "Заявка на обслуживание — GARAGE 24",
    "",
    `Имя: ${values.name}`,
    `Телефон: ${values.phone}`,
    `Автомобиль: ${values.car}`,
    `Услуга: ${values.service}`,
    `Комментарий: ${values.message || "не указан"}`
  ].join("\n");
}

async function copyRequest(text, button) {
  const originalText = button.textContent;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      const copied = document.execCommand("copy");
      helper.remove();
      if (!copied) throw new Error("Clipboard is unavailable");
    }
    button.textContent = "Скопировано ✓";
  } catch (error) {
    button.textContent = "Выдели текст и скопируй";
    const requestText = formResult ? formResult.querySelector("pre") : null;
    if (requestText) {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(requestText);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }

  window.setTimeout(() => {
    if (button.isConnected) button.textContent = originalText;
  }, 2600);
}

if (bookingForm && formResult) {
  bookingForm.addEventListener("input", (event) => {
    const target = event.target;
    if (target && target.hasAttribute("aria-invalid")) {
      target.removeAttribute("aria-invalid");
      const label = target.closest("label");
      const error = label ? label.querySelector(".field-error") : null;
      if (error) error.textContent = "";
    }
    formResult.hidden = true;
  });

  bookingForm.addEventListener("change", () => {
    formResult.hidden = true;
  });

  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = validateForm();

    if (!result.valid) {
      formResult.hidden = true;
      result.firstInvalid.focus();
      return;
    }

    const requestText = buildRequestText(result.values);
    formResult.replaceChildren();

    const title = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = "Заявка подготовлена.";
    title.append(strong, document.createTextNode(" Демо-сайт пока не отправляет её автоматически."));

    const message = document.createElement("pre");
    message.textContent = requestText;
    formResult.append(title, message);

    const whatsappNumber = WHATSAPP_NUMBER.replace(/\D/g, "");
    if (whatsappNumber.length >= 7 && whatsappNumber.length <= 15) {
      const whatsappLink = document.createElement("a");
      whatsappLink.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(requestText)}`;
      whatsappLink.target = "_blank";
      whatsappLink.rel = "noopener noreferrer";
      whatsappLink.textContent = "Открыть WhatsApp";
      formResult.append(whatsappLink);
    } else {
      const note = document.createElement("p");
      note.textContent = "Чтобы отправлять заявки в WhatsApp, добавь номер сервиса в начале файла script.js. Пока можно скопировать текст:";
      const copyButton = document.createElement("button");
      copyButton.type = "button";
      copyButton.textContent = "Скопировать заявку";
      copyButton.addEventListener("click", () => copyRequest(requestText, copyButton));
      formResult.append(note, copyButton);
    }

    formResult.hidden = false;
    formResult.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}
