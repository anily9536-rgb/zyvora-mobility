import React from "react";
import { View, Text, Linking, TouchableOpacity } from "react-native";

export default function CaptainLiveMap({ location }) {
  const latitude = Number(location?.latitude);
  const longitude = Number(location?.longitude);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  const mapUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;

  return (
    <View style={{
      height: 240,
      marginTop: 12,
      borderRadius: 12,
      overflow: "hidden",
      backgroundColor: "#E8F5F2",
      justifyContent: "center",
      alignItems: "center",
      padding: 16
    }}>
      <Text style={{ fontSize: 18, fontWeight: "bold", color: "#087F6A" }}>
        ZYVORA Captain Location
      </Text>

      <Text style={{ marginTop: 10, color: "#333" }}>
        Latitude: {latitude}
      </Text>

      <Text style={{ marginTop: 4, color: "#333" }}>
        Longitude: {longitude}
      </Text>

      <TouchableOpacity
        onPress={() => Linking.openURL(mapUrl)}
        style={{
          marginTop: 16,
          backgroundColor: "#087F6A",
          paddingVertical: 12,
          paddingHorizontal: 20,
          borderRadius: 8
        }}
      >
        <Text style={{ color: "#FFFFFF", fontWeight: "bold" }}>
          Open Live Location Map
        </Text>
      </TouchableOpacity>
    </View>
  );
}
