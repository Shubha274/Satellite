import { useState, useEffect } from "react";
import * as Cesium from "cesium";
import * as satellite from "satellite.js";

function App(): JSX.Element {
  const [tle1, setTle1] = useState<string>("");
  const [tle2, setTle2] = useState<string>("");

  const [viewer, setViewer] = useState<Cesium.Viewer | null>(null);
  const [satEntity, setSatEntity] = useState<Cesium.Entity | null>(null);

  // Create Cesium Viewer ONCE
  useEffect(() => {
    const cesiumViewer = new Cesium.Viewer("cesiumContainer", {
      shouldAnimate: true,
      imageryProvider: false as any, // to avoid TS strict issues
    });

    setViewer(cesiumViewer);

    return () => {
      cesiumViewer.destroy();
    };
  }, []);

  const startTracking = (): void => {
    if (!viewer) {
      alert("Cesium Viewer not ready");
      return;
    }

    if (!tle1 || !tle2) {
      alert("Please enter both TLE lines");
      return;
    }

    // Convert TLE → satellite record
    const satrec = satellite.twoline2satrec(tle1, tle2);

    let entity = satEntity;

    if (!entity) {
      entity = viewer.entities.add({
        point: {
          pixelSize: 10,
          color: Cesium.Color.RED,
        },
      });

      setSatEntity(entity);
      viewer.trackedEntity = entity;
    }

    // Update satellite position every second
    setInterval(() => {
      const now = new Date();

      const pv = satellite.propagate(satrec, now);
      if (!pv.position) return;

      const gmst = satellite.gstime(now);
      const geo = satellite.eciToGeodetic(pv.position, gmst);

      const lon = satellite.degreesLong(geo.longitude);
      const lat = satellite.degreesLat(geo.latitude);
      const height = geo.height * 1000; // km → meters

      entity!.position = Cesium.Cartesian3.fromDegrees(lon, lat, height);
    }, 1000);
  };

  return (
    <>
      {/* INPUT PANEL */}
      <div style={{ padding: "10px" }}>
        <textarea
          placeholder="Enter TLE Line 1"
          value={tle1}
          onChange={(e) => setTle1(e.target.value)}
          rows={2}
          cols={70}
        />
        <br />

        <textarea
          placeholder="Enter TLE Line 2"
          value={tle2}
          onChange={(e) => setTle2(e.target.value)}
          rows={2}
          cols={70}
        />
        <br />

        <button onClick={startTracking}>Track Satellite</button>
      </div>

      {/* CESIUM MAP */}
      <div id="cesiumContainer" style={{ width: "100%", height: "80vh" }} />
    </>
  );
}

export default App;
