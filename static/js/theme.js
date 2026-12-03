// Apply the saved light/dark theme before the page draws (avoids a flash)
document.documentElement.dataset.theme = localStorage.getItem("theme") || "dark";
