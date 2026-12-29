import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";

export default function CaptainLiveMap({ location }) {
  const mapRef = useRef(null);
  const mapReady = useRef(false);

  const latitude = Number(location?.latitude);
  const longitude = Number(location?.longitude);

  useEffect(() => {
    if (!mapReady.current || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

    mapRef.current?.injectJavaScript(`
      if (window.updateCaptainLocation) {
        window.updateCaptainLocation(${latitude}, ${longitude});
      }
      true;
    `);
  }, [latitude, longitude]);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  const mapHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      <style>
        html, body, #map {
          height: 100%;
          width: 100%;
          margin: 0;
          padding: 0;
        }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <script>
        const map = L.map('map').setView([${latitude}, ${longitude}], 16);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19
        }).addTo(map);

        const captainMarker = L.circleMarker([${latitude}, ${longitude}], {
          radius: 11,
          color: '#FFFFFF',
          weight: 3,
          fillColor: '#12A58F',
          fillOpacity: 1
        }).addTo(map).bindPopup('ZYVORA Captain');

        window.updateCaptainLocation = function(lat, lng) {
          captainMarker.setLatLng([lat, lng]);
          map.panTo([lat, lng]);
        };
      </script>
    </body>
    </html>
  `;

  return (
    <View style={{
      height: 240,
      marginTop: 12,
      borderRadius: 12,
      overflow: "hidden"
    }}>
      <WebView
        ref={mapRef}
        source={{ html: mapHtml }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        originWhitelist={["*"]}
        onLoadEnd={() => {
          mapReady.current = true;
          mapRef.current?.injectJavaScript(`
            window.updateCaptainLocation(${latitude}, ${longitude});
            true;
          `);
        }}
      />
    </View>
  );
}
