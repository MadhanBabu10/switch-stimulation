SWITCH | COOLANT PROCESS SIMULATOR

OPERATOR WORKFLOW
In Operator eye, use the on-screen arrows, drag the factory scene, or focus the scene and use the keyboard arrows. Select Follow operator or press Home to return to automatic framing. Your chosen angle stays in place when operating the touchscreen. The arrows and drag also work in Clean view.

After the delivery scan, select the Coolant Machine Tank or Vehicle Tank and choose Walk to the tank. The operator takes the outer aisle to its simulated delivery controls. In a manual Operator eye run, click Start delivery there. The camera frames the inlet and tank while FM3 shows the live discharge. Very short transfers are slowed in Operator eye so the incoming stream stays visible during the demo.

Select Operator eye during Present factory to see the machines from the aisle at eye level. Select Walk to the station, then click Scan code or Start on the station touchscreen. The gloved operator reaches for the screen, and the camera turns toward the active tank after the action. Use Wave while standing still. Clean view clears the panels and labels so you can see the machinery. Select Show controls to return to the panel. Play full presentation performs each scan and touch automatically and waits for your delivery choice. Select Orbit camera at any point to see the same batch from outside.

Select Present factory. Press Play full presentation, or use the individual action button to advance each step. The operator walks down the aisle, scans at the work order and destination stations, and reaches for the dosing, mixer and delivery controls. The default SW-1000-70 work order requests 700 L of water and 300 L of concentrate. After the delivery station scan, select the Coolant Machine Tank or Vehicle Tank and press Start delivery. Watch the three live meters during the demonstration. Reset restores starting tank inventories, zeros the meters and returns the operator to the starting position at any point. Completed receipts are retained in browser storage.
The scan field accepts text from a USB scanner that types into a focused field, or from a keyboard. These demo codes stand in for Switch Mobility's future work order and destination data. The completion history is stored only in this browser.

Open index.html in a desktop browser. If you received switch.zip, extract the entire folder first. Keep the image, scripts, and stylesheet beside index.html. The simulator runs locally and requires no installation, server or internet connection.

FIRST DEMO
During filling, a falling jet enters the receiving tank and ripples spread where it meets the rising surface. Watch both feed nozzles in the Mixing Tank and the selected outlet during discharge. Select a pump or meter label in Factory view to see live flow and transferred volume. The assembly hall artwork takes visual cues from the supplied factory videos.
The factory now occupies the browser viewport. Use Full screen for presentations. Open Batch controls for recipe and manual actions, or Instruments for all levels, meter readings and process events. On narrow phones, swipe horizontally to follow the whole factory.
1. Keep Auto, 1,000 L, 70% DM water, Plant, and 30x speed.
2. Press Start batch. Each meter shows the current rate in L/min and the litres sent since the batch started.
3. Drag directly in the live 3D factory to orbit the equipment and buses. Scroll to zoom or use Reset view to return to the initial angle. Left and right arrow keys rotate a focused canvas.
4. During discharge, Flow Meter 3 counts delivery to the selected destination. A completed default batch adds 1,000 L to the plant tank. The depot tank stays at its initial level.
5. Reset batch restores all five starting inventories and clears the event log. Select Depot to demonstrate the second delivery route.

MANUAL MODE
Choose Manual before starting. The simulator guides the same recipe in stages. For each transfer, open the named valve and start its pump. Either order is allowed. A closed valve produces zero simulated flow. The pump and valve switch off when the dose is met. Mixing is timed. Open the selected destination valve and start the discharge pump to deliver the batch. Pause holds all volumes. Changing speed takes effect immediately.

DEMO PARAMETERS
The source sketch defines the equipment names and intended connections. Its unclear annotations require plant confirmation. All capacities, starting inventories, metering rates, sensor thresholds, blend time and recipe in this prototype are illustrative. Sequential dosing and exclusive destination selection are demo assumptions. There is no hardware connection.

Tank                        Capacity (L)    Initial (L)
DM Water Tank                    8,000          6,000
Mixing Tank                      2,000              0
Coolant Tank                     4,000          3,000
Coolant Machine Tank (Plant)     2,000            500
Vehicle Tank (Depot)             1,500            250

DM water flow 120 L/min. Concentrate flow 75 L/min. Discharge flow 180 L/min. Blend time 20 simulated seconds. Gauge percent is current litres divided by capacity. Full and empty stops use capacity and zero volume respectively. Example: choose 1,800 L to Depot. With 250 L initially present, delivery stops after 1,250 L and leaves 550 L in the mixing tank.

The live 3D factory is the opening view. The optional Front image provides a fixed photographic-style perspective with the same tank levels and meter readings. Factory architecture, scale and equipment finishes are conceptual. FM3 measures outgoing discharge.
The live factory includes a rotatable operator figure coloured from the supplied reference: orange hard hat, safety glasses, light-blue SWITCH shirt, dark cargo trousers, grey gloves and black boots. The supplied Meshy URLs did not provide exported 3D model files in this project, so this figure is a built-in illustrated model. The standing, tablet and walking Meshy meshes still require exportable assets before their exact geometry or animation can be integrated.

FILES
index.html opens the simulator. process.js calculates transfers and checks volume limits. plant.js draws and rotates the 3D plant from spatial coordinates. app.js connects the controls, readings, and animations. style.css contains the layout and visual styles. factory.png is the factory illustration.
