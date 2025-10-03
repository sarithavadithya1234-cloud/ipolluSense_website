async function checkNetworkStatus() {
    const statusElement = document.getElementById("network-status");
    try {
        await fetch("https://www.google.com/favicon.ico", { method: "HEAD", mode: "no-cors" });
        statusElement.textContent = "🟢 Online";
        statusElement.style.color = "green";
    } catch (error) {
        statusElement.textContent = "🔴 Offline";
        statusElement.style.color = "red";
    }
}

window.addEventListener("load", checkNetworkStatus);
window.addEventListener("online", checkNetworkStatus);
window.addEventListener("offline", checkNetworkStatus);
setInterval(checkNetworkStatus, 5000);

let airQualityChart;
let autoRefreshInterval;

async function getRealAirQualityData(lat = 13.0827, lon = 80.2707) {
    const apiKey = 'YOUR_API_KEY'; // 🔁 Replace with your real API key
    const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`;
    const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;

    try {
        const [airRes, weatherRes] = await Promise.all([
            fetch(url),
            fetch(weatherUrl)
        ]);
        const airData = await airRes.json();
        const weatherData = await weatherRes.json();

        const components = airData.list[0].components;
        const aqi = airData.list[0].main.aqi;

        return {
            AQI: aqi * 50, // Scale AQI for bar chart range
            PM25: components.pm2_5,
            PM10: components.pm10,
            CO: components.co,
            NO2: components.no2,
            VOC: components.o3, // Ozone as VOC proxy
            C2H5OH: Math.random() * 150,
            Temperature: weatherData.main.temp,
            Humidity: weatherData.main.humidity
        };
    } catch (error) {
        console.error("Error fetching real data:", error);
        return getRandomData(); // Fallback
    }
}

function getRandomData() {
    return {
        AQI: Math.floor(Math.random() * 100),
        PM25: Math.floor(Math.random() * 100),
        PM10: Math.floor(Math.random() * 120),
        CO: Math.floor(Math.random() * 50),
        NO2: Math.floor(Math.random() * 20),
        VOC: Math.floor(Math.random() * 20),
        C2H5OH: Math.floor(Math.random() * 150),
        Temperature: (Math.random() * 10 + 20).toFixed(1),
        Humidity: (Math.random() * 20 + 40).toFixed(1)
    };
}

async function updateSlides() {
    let slidesContainer = document.getElementById("slides");
    slidesContainer.innerHTML = "";
    let dataList = [];

    for (let i = 0; i < 5; i++) {
        let data = await getRealAirQualityData();
        dataList.push(data);

        let slide = document.createElement("div");
        slide.className = "slide";
        slide.innerHTML = `
            <b>Real AQI:</b> ${data.AQI}<br>
            <b>PM 2.5:</b> ${data.PM25} μg/m³<br>
            <b>PM 10:</b> ${data.PM10} μg/m³<br>
            <b>CO:</b> ${data.CO}<br>
            <b>NO2:</b> ${data.NO2}<br>
            <b>VOC (O3):</b> ${data.VOC}<br>
            <b>C2H5OH:</b> ${data.C2H5OH.toFixed(1)}<br>
            <b>Temperature:</b> ${data.Temperature}°C<br>
            <b>Humidity:</b> ${data.Humidity}%
        `;
        slidesContainer.appendChild(slide);
    }

    updateChart(dataList);
}

function updateChart(dataList) {
    let ctx = document.getElementById('airQualityChart').getContext('2d');
    if (airQualityChart) airQualityChart.destroy();

    let avg = dataList.reduce((acc, val) => {
        return {
            AQI: acc.AQI + val.AQI,
            PM25: acc.PM25 + val.PM25,
            PM10: acc.PM10 + val.PM10,
            CO: acc.CO + val.CO,
            NO2: acc.NO2 + val.NO2,
            VOC: acc.VOC + val.VOC
        };
    }, { AQI: 0, PM25: 0, PM10: 0, CO: 0, NO2: 0, VOC: 0 });

    Object.keys(avg).forEach(key => avg[key] /= dataList.length);

    airQualityChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['AQI', 'PM2.5', 'PM10', 'CO', 'NO2', 'VOC'],
            datasets: [{
                label: 'Average Levels',
                data: [avg.AQI, avg.PM25, avg.PM10, avg.CO, avg.NO2, avg.VOC],
                backgroundColor: ['#FF5733', '#33FF57', '#3357FF', '#FF33A1', '#A133FF', '#FFA133']
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

function refreshData() {
    updateSlides();
}

function toggleAutoRefresh() {
    let checkbox = document.getElementById("autoRefresh");
    if (checkbox.checked) {
        autoRefreshInterval = setInterval(refreshData, 12000);
    } else {
        clearInterval(autoRefreshInterval);
    }
}

updateSlides(); // Initial load
