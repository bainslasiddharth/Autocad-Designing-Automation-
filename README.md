# Bridge CAD

Open `index.html` in a modern browser. The drawing preview and **Download DXF** run locally without a build step.

Choose **I-Girder**, **T-Girder**, **Crash Barrier** or **Jersey Barrier** in the header. Edits stay in memory while you switch within the open page. Use `#t-girder`, `#crash-barrier` or `#jersey-barrier` at the end of the address to open that drawing directly.

## Jersey Barrier

1. Choose **All views**, **Elevation**, **End profile** or **Isometric**. Double-click a drawing in the overview to inspect it and double-click again to return.
2. Edit the overall dimensions and end profile in millimetres. The curve inset applies to each side. The preview and DXF include the matching circular arcs and isometric projection. The layer controls affect the preview only.
3. Download the original DWG, DXF or solid STEP model. After editing, use **Download DXF** and save as DWG in AutoCAD. **Reset** restores the original 1,250 × 820 × 880 mm drawing and STEP model.

## T-Girder

1. Choose **23.85 m** for a slope at the right end or **11.50 m** for slopes at both ends. Each profile has independent settings.
2. Select the plan, elevation or a section to inspect it. Double-click a drawing in **All views** to focus on it. Double-click again to return. The view and layer controls affect the preview only.
3. Enter dimensions in millimetres. The slope length is measured horizontally. The double-slope profile uses the same flat length and slope length at each end.
4. **Download DWG** and **Download DXF** provide the original review drafts. After editing, use **Download DXF** and choose Save As in AutoCAD to create a DWG. Reset restores the selected profile. Both exports contain the full-size model and an A1 layout.

Verify the assumed 100 mm flange, 150 × 100 mm haunches, 25 × 25 mm chamfers and end depths of 800 mm or 575 mm before construction.

## Crash Barrier

1. Use **Both views**, **Side view** or **Section A-A** to inspect the drawing. Open **Layers** to show the slope intersections before rounding.
2. Enter dimensions in millimetres. The original draft uses 620 mm and 350 mm for the upper and lower intersections. Verify both heights before construction.
3. **Download DXF** exports both views at 1:1 in millimetres, with closed polylines, tangent arcs and 15 editable dimensions. The default A3 layout uses a locked 1:10 viewport.
4. **Download DWG** provides the original AutoCAD 2010 draft. After changing a value, use **Download DXF** and save as DWG in AutoCAD. **Reset** restores the original values and DWG download.

## I-Girder

1. Select a preset or enter the girder dimensions in millimetres.
2. Choose cross-section, plan, elevation or all views to inspect the preview.
3. Set the export views in **Drawing output**. The preview tabs and visibility toggles affect the screen only.
4. Under **Dimension styles**, adjust the scale and arrowheads, or choose **Restore DWG settings**.
5. Select **Download DXF** to save an AutoCAD 2000 (AC1015) drawing with editable polylines and linear dimensions.

The geometry is 1:1 in millimetres. The default section style is `AM_ISA_SKANT_30A` at 1:30. Plan and elevation use `AM_ISA_SKANT_90A` at 1:90. These scales affect annotation sizes. AutoCAD uses `romans.shx` for dimension text.

**Excel Online** optionally posts the parameter payload to a Power Automate webhook. That workflow uses the DXF returned by the external service. Keep webhook URLs private. The browser remembers the URL in local storage.
