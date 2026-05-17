import axios from 'axios';

axios.get('https://data-cloud.flightradar24.com/zones/fcgi/data.js?bounds=70.1,59.5,20.5,31.6', {
  headers: {
    'User-Agent': 'Mozilla/5.0'
  }
}).then(res => {
  const data = res.data;
  console.log("Keys:", Object.keys(data).slice(0, 5));
  for (let key in data) {
    if (key !== 'full_count' && key !== 'version' && Array.isArray(data[key])) {
      console.log("Sample Data:", data[key]);
      break;
    }
  }
}).catch(err => console.error(err.message));
