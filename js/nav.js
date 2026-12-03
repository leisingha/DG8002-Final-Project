// nav.js
// Shared by every page: the mobile menu button, the dark mode button,
// and marking which nav link is the current page.

const THEME_KEY = "fightweek-theme";

// localStorage can throw in some browsers (private mode, blocked storage),
// so these two helpers wrap it in try/catch
function saveTheme(value) {
  try {
    localStorage.setItem(THEME_KEY, value);
  } catch (error) {
    // nothing to do, the theme just won't be remembered
  }
}

function loadTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch (error) {
    return null;
  }
}

function applyTheme(theme, button) {
  if (theme === "dark") {
    document.body.classList.add("dark");
    button.textContent = "light mode";
    button.setAttribute("aria-pressed", "true");
  } else {
    document.body.classList.remove("dark");
    button.textContent = "dark mode";
    button.setAttribute("aria-pressed", "false");
  }
}

function markCurrentPage() {
  const links = document.querySelectorAll(".nav-link");
  let page = window.location.pathname.split("/").pop();

  // the site root ("/") shows index.html
  if (page === "") {
    page = "index.html";
  }

  for (let i = 0; i < links.length; i++) {
    if (links[i].getAttribute("href") === page) {
      links[i].setAttribute("aria-current", "page");
    }
  }
}

export function setupNav() {
  const menuButton = document.getElementById("menu-toggle");
  const nav = document.getElementById("main-nav");
  const themeButton = document.getElementById("theme-toggle");

  // event handler 1: open and close the menu on small screens
  menuButton.addEventListener("click", function () {
    const isOpen = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.textContent = isOpen ? "close" : "menu";
  });

  // event handler 2: switch between light and dark mode
  themeButton.addEventListener("click", function () {
    let newTheme = "dark";
    if (document.body.classList.contains("dark")) {
      newTheme = "light";
    }
    applyTheme(newTheme, themeButton);
    saveTheme(newTheme);
  });

  // event handler 3: Escape closes the open menu
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      nav.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.textContent = "menu";
      menuButton.focus();
    }
  });

  applyTheme(loadTheme(), themeButton);
  markCurrentPage();
}
