const API_KEY = "YOUR_OPENWEATHERMAP_API_KEY"; // استبدل هنا بـ API Key الخاص بك
const BASE_URL = "https://api.openweathermap.org/data/2.5";

const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const geoBtn = document.getElementById("geo-btn");
const currentWeatherContainer = document.getElementById("current-weather-card");
const forecastContainer = document.getElementById("forecast-container");
const recentCitiesContainer = document.getElementById("recent-cities");
const errorMessage = document.getElementById("error-message");

// تهيئة التطبيق
document.addEventListener("DOMContentLoaded", () => {
  renderRecentCities();
  searchBtn.addEventListener("click", () => handleSearch());
  geoBtn.addEventListener("click", getGeoLocationWeather);
  cityInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") handleSearch();
  });
});

function handleSearch(cityName = null) {
  const city = cityName || cityInput.value.trim();
  if (!city) return showError("يرجى إدخال اسم المدينة.");

  clearError();
  fetchWeatherData(city);
}

// جلب البيانات بواسطة اسم المدينة
async function fetchWeatherData(city) {
  try {
    const currentRes = await fetch(
      `${BASE_URL}/weather?q=${city}&units=metric&lang=ar&appid=${API_KEY}`
    );

    if (!currentRes.ok) throw new Error("لم يتم العثور على المدينة. تأكد من الاسم واعد المحاولة.");
    const currentData = await currentRes.json();

    const forecastRes = await fetch(
      `${BASE_URL}/forecast?q=${city}&units=metric&lang=ar&appid=${API_KEY}`
    );
    const forecastData = await forecastRes.json();

    displayCurrentWeather(currentData);
    displayForecast(forecastData);
    saveCityToLocalStorage(currentData.name);
  } catch (err) {
    showError(err.message);
  }
}

// جلب الطقس عبر الجغرافية (Bonus Feature)
function getGeoLocationWeather() {
  if (!navigator.geolocation) {
    return showError("خاصية تحديد الموقع غير مدعومة في متصفحك.");
  }

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;
      try {
        clearError();
        const currentRes = await fetch(
          `${BASE_URL}/weather?lat=${latitude}&lon=${longitude}&units=metric&lang=ar&appid=${API_KEY}`
        );
        const currentData = await currentRes.json();

        const forecastRes = await fetch(
          `${BASE_URL}/forecast?lat=${latitude}&lon=${longitude}&units=metric&lang=ar&appid=${API_KEY}`
        );
        const forecastData = await forecastRes.json();

        displayCurrentWeather(currentData);
        displayForecast(forecastData);
        saveCityToLocalStorage(currentData.name);
      } catch (err) {
        showError("تعذر جلب بيانات الطقس لموقعك الحالي.");
      }
    },
    () => showError("تم رفض إذن الوصول إلى الموقع.")
  );
}

// عرض طقس اليوم
function displayCurrentWeather(data) {
  const iconCode = data.weather[0].icon;
  const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;

  currentWeatherContainer.className = "card main-card";
  currentWeatherContainer.innerHTML = `
    <h2>${data.name}، ${data.sys.country}</h2>
    <div class="weather-header">
      <img src="${iconUrl}" alt="${data.weather[0].description}">
      <span class="temp-large">${Math.round(data.main.temp)}°C</span>
    </div>
    <p><strong>حالة الطقس:</strong> ${data.weather[0].description}</p>
    <div class="details-grid">
      <div>💧 الرطوبة: ${data.main.humidity}%</div>
      <div>💨 الرياح: ${data.wind.speed} م/ث</div>
    </div>
  `;
}

// عرض توقعات الـ 5 أيام (تصفية القائمة ليوم واحد في كل 24 ساعة)
function displayForecast(data) {
  forecastContainer.innerHTML = "";

  // تصفية نتائج الـ Forecast للوصول إلى توقع واحد يومياً الساعة 12:00 ظهراً
  const dailyForecasts = data.list.filter(item => item.dt_txt.includes("12:00:00"));

  dailyForecasts.forEach(item => {
    const date = new Date(item.dt_txt).toLocaleDateString('ar-EG', { weekday: 'long', month: 'short', day: 'numeric' });
    const iconCode = item.weather[0].icon;
    const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;

    const forecastCard = document.createElement("div");
    forecastCard.className = "forecast-card";
    forecastCard.innerHTML = `
      <h4>${date}</h4>
      <img src="${iconUrl}" alt="${item.weather[0].description}">
      <p><strong>${Math.round(item.main.temp)}°C</strong></p>
      <small>${item.weather[0].description}</small>
    `;
    forecastContainer.appendChild(forecastCard);
  });
}

// حفظ آخر 3 مدن في localStorage
function saveCityToLocalStorage(cityName) {
  let cities = JSON.parse(localStorage.getItem("recentCities")) || [];

  // إزالة المدينة إذا كانت موجودة مسبقاً لتجنب التكرار
  cities = cities.filter(c => c.toLowerCase() !== cityName.toLowerCase());

  // إضافة المدينة في البداية
  cities.unshift(cityName);

  // الاحتفاظ بأول 3 مدن فقط
  if (cities.length > 3) cities.pop();

  localStorage.setItem("recentCities", JSON.stringify(cities));
  renderRecentCities();
}

// عرض أزرار المدن المحفوظة
function renderRecentCities() {
  const cities = JSON.parse(localStorage.getItem("recentCities")) || [];
  recentCitiesContainer.innerHTML = "";

  cities.forEach(city => {
    const btn = document.createElement("button");
    btn.className = "recent-btn";
    btn.textContent = city;
    btn.addEventListener("click", () => handleSearch(city));
    recentCitiesContainer.appendChild(btn);
  });
}

function showError(msg) {
  errorMessage.textContent = msg;
  errorMessage.classList.remove("hidden");
}

function clearError() {
  errorMessage.textContent = "";
  errorMessage.classList.add("hidden");
}