# I-Girder Generator

Open `index.html` in a modern browser. The drawing preview and **Download DXF** run locally without a build step.

1. Select a preset or enter the girder dimensions in millimetres.
2. Choose cross-section, plan, elevation or all views to inspect the preview.
3. Set the export views in **Drawing output**. The preview tabs and visibility toggles affect the screen only.
4. Under **Dimension styles**, adjust the scale and arrowheads, or choose **Restore DWG settings**.
5. Select **Download DXF** to save an AutoCAD 2000 (AC1015) drawing with editable polylines and linear dimensions.

The geometry is 1:1 in millimetres. The default section style is `AM_ISA_SKANT_30A` at 1:30. Plan and elevation use `AM_ISA_SKANT_90A` at 1:90. These scales affect annotation sizes. AutoCAD uses `romans.shx` for dimension text.

**Excel Online** optionally posts the parameter payload to a Power Automate webhook. That workflow uses the DXF returned by the external service. Keep webhook URLs private. The browser remembers the URL in local storage.
