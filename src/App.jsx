import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import axios from 'axios';
import './App.css';

// SVG Icon for the airplane
const createPlaneIcon = (rotation) => {
  return L.divIcon({
    className: 'plane-icon',
    html: `<svg style="transform: rotate(${rotation}deg)" viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
      <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" fill="#ff0000"/>
    </svg>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
};

function App() {
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Finland Bounding Box roughly: lamax=70.1, lamin=59.5, lomax=31.6, lomin=20.5
  const lamin = 59.5;
  const lamax = 70.1;
  const lomin = 20.5;
  const lomax = 31.6;

  const fetchFlights = async () => {
    try {
      // Using Vite Proxy to bypass CORS and rate limits from OpenSky by using Flightradar24 format
      // Note: FR24 bounds are format => top_lat,bottom_lat,left_lon,right_lon
      const url = `/api/flights?bounds=${lamax},${lamin},${lomin},${lomax}&faa=1&satellite=1&mlat=1&flarm=1&adsb=1&gnd=1&air=1&vehicles=1&estimated=1&maxage=14400&gliders=1&stats=1`;
      const response = await axios.get(url);
      
      const rawData = response.data;
      const parsedFlights = [];
      
      for (const key in rawData) {
        if (key !== 'full_count' && key !== 'version' && Array.isArray(rawData[key])) {
          const f = rawData[key];
          // f index mapping from FR24:
          // 0: hex/icao24, 1: lat, 2: lon, 3: heading, 4: alt (ft), 5: speed (kt), 
          // 8: aircraft code, 9: registration, 11: from, 12: to, 13: flight #, 16: callsign, 18: airline
          parsedFlights.push({
            id: key,
            icao24: f[0],
            latitude: f[1],
            longitude: f[2],
            true_track: f[3],
            altitude_ft: f[4],
            velocity_kt: f[5],
            model: f[8],
            registration: f[9],
            origin: f[11],
            destination: f[12],
            flight_number: f[13],
            callsign: f[16],
            airline: f[18]
          });
        }
      }
      
      setFlights(parsedFlights);
      setError(null);
    } catch (err) {
      console.error('Error fetching flights:', err);
      if (!flights.length) {
        setError('Could not fetch flights. Check internet connection or CORS.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFlights();
    // FR24 can be polled every 8 seconds relatively safely
    const interval = setInterval(fetchFlights, 8000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="app-container">
      <header className="header">
        <h1>Finland Flight Radar</h1>
        <div className="status">
          {loading ? 'Live Loading...' : `Live Tracking ${flights.length} Flights`}
        </div>
      </header>
      {error && <div className="error-banner">{error}</div>}
      <main className="map-container">
        <MapContainer 
          center={[64.0, 26.0]} 
          zoom={5} 
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          {flights.map((flight) => {
            if (!flight.latitude || !flight.longitude) return null;

            return (
              <Marker 
                key={flight.id} 
                position={[flight.latitude, flight.longitude]} 
                icon={createPlaneIcon(flight.true_track || 0)}
              >
                <Popup>
                  <div className="popup-info">
                    <h3>Flight: {flight.callsign?.trim() || flight.flight_number || 'Unknown'}</h3>
                    {flight.airline && <p><strong>Airline:</strong> {flight.airline}</p>}
                    <p><strong>Route:</strong> {flight.origin || 'N/A'} ➔ {flight.destination || 'N/A'}</p>
                    <p><strong>Altitude:</strong> {flight.altitude_ft ? `${Math.round(flight.altitude_ft * 0.3048)} m` : 'N/A'}</p>
                    <p><strong>Speed:</strong> {flight.velocity_kt ? `${Math.round(flight.velocity_kt * 1.852)} km/h` : 'N/A'}</p>
                    <p><strong>Heading:</strong> {flight.true_track ? `${flight.true_track}°` : 'N/A'}</p>
                    <p><strong>Aircraft:</strong> {flight.model || 'Unknown'} ({flight.registration || 'N/A'})</p>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </main>
    </div>
  );
}

export default App;
