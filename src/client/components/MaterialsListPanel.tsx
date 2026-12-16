import { useMemo } from "react";
import { computeMaterialsList, fromSixteenths, toSixteenths } from "framing-engine";
import type { CutListLine, FramingMember, MaterialsList } from "framing-engine";
import { downloadCsv, toCsv } from "../lib/csv.js";
import { formatInchesDisplay } from "../lib/formatInches.js";
import { usePreferences } from "../preferences/PreferencesContext.js";
import type { FramingMemberJson, Wall } from "../api/types.js";

function toEngineMember(m: FramingMemberJson): FramingMember {
  return {
    type: m.type,
    x0In16: toSixteenths(m.x0In),
    x1In16: toSixteenths(m.x1In),
    y0In16: toSixteenths(m.y0In),
    y1In16: toSixteenths(m.y1In),
    openingId: m.openingId,
    headerInfo: m.headerInfo,
  };
}

function cutListRows(lines: CutListLine[], mode: Parameters<typeof formatInchesDisplay>[1]): (string | number)[][] {
  return lines.map((l) => [l.sizeLabel, formatInchesDisplay(fromSixteenths(l.lengthIn16), mode), l.quantity, l.exceedsRawStudLength ? "exceeds raw stud length" : ""]);
}

function CutListTable({ title, lines, mode }: { title: string; lines: CutListLine[]; mode: Parameters<typeof formatInchesDisplay>[1] }) {
  if (lines.length === 0) return null;
  return (
    <div className="materials-list-section">
      <h3>{title}</h3>
      <table>
        <thead>
          <tr>
            <th>Size</th>
            <th>Length</th>
            <th>Qty</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i} className={l.exceedsRawStudLength ? "exceeds-raw-length" : undefined}>
              <td>{l.sizeLabel}</td>
              <td>{formatInchesDisplay(fromSixteenths(l.lengthIn16), mode)}</td>
              <td>{l.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MaterialsListPanel({ wall, members }: { wall: Wall; members: FramingMemberJson[] }) {
  const { unitDisplay } = usePreferences();

  const materials: MaterialsList = useMemo(() => {
    const layout = {
      wall: { lengthIn16: toSixteenths(wall.lengthIn), heightIn16: toSixteenths(wall.heightIn), studSize: wall.studSize, ocSpacingIn: wall.ocSpacingIn, topPlateMode: wall.topPlateMode },
      openings: [],
      members: members.map(toEngineMember),
      warnings: [],
    };
    return computeMaterialsList(layout, { rawStudLengthIn16: toSixteenths(wall.rawStudLengthIn) });
  }, [wall, members]);

  function exportCsv() {
    const rows: (string | number)[][] = [];
    rows.push(["Stud cut list"]);
    rows.push(["Size", "Length", "Qty"]);
    rows.push(...cutListRows(materials.studCutList, unitDisplay).map((r) => r.slice(0, 3)));
    rows.push([]);
    rows.push(["Plate & sill cut list"]);
    rows.push(["Size", "Length", "Qty"]);
    rows.push(...cutListRows(materials.plateAndSillCutList, unitDisplay).map((r) => r.slice(0, 3)));
    rows.push([]);
    rows.push(["Header cut list"]);
    rows.push(["Size", "Length", "Qty"]);
    rows.push(...cutListRows(materials.headerCutList, unitDisplay).map((r) => r.slice(0, 3)));
    rows.push([]);
    rows.push(["Raw stud purchase"]);
    rows.push(["Length", "Qty"]);
    for (const line of materials.rawStudPurchase) rows.push([formatInchesDisplay(fromSixteenths(line.lengthIn16), unitDisplay), line.quantity]);
    rows.push([]);
    rows.push(["Nail counts"]);
    rows.push(["Size", "Joints", "Nails/joint", "Total nails"]);
    for (const line of materials.nailCounts) rows.push([line.sizeLabel, line.joints, line.nailsPerJoint, line.totalNails]);

    downloadCsv(`${wall.name || "wall"}-materials.csv`, toCsv(rows));
  }

  return (
    <section className="materials-list">
      <header className="page-header">
        <h2>Materials list</h2>
        <button type="button" onClick={exportCsv}>
          Export CSV
        </button>
      </header>

      {materials.warnings.length > 0 && (
        <ul className="form-warning">
          {materials.warnings.map((w, i) => (
            <li key={i}>{w.message}</li>
          ))}
        </ul>
      )}

      <CutListTable title="Studs" lines={materials.studCutList} mode={unitDisplay} />
      <CutListTable title="Plates & sills" lines={materials.plateAndSillCutList} mode={unitDisplay} />
      <CutListTable title="Headers" lines={materials.headerCutList} mode={unitDisplay} />

      {materials.rawStudPurchase.length > 0 && (
        <div className="materials-list-section">
          <h3>Raw stud purchase</h3>
          <table>
            <thead>
              <tr>
                <th>Length</th>
                <th>Qty</th>
              </tr>
            </thead>
            <tbody>
              {materials.rawStudPurchase.map((line, i) => (
                <tr key={i}>
                  <td>{formatInchesDisplay(fromSixteenths(line.lengthIn16), unitDisplay)}</td>
                  <td>{line.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {materials.nailCounts.length > 0 && (
        <div className="materials-list-section">
          <h3>Nails</h3>
          <table>
            <thead>
              <tr>
                <th>Size</th>
                <th>Joints</th>
                <th>Nails/joint</th>
                <th>Total nails</th>
              </tr>
            </thead>
            <tbody>
              {materials.nailCounts.map((line, i) => (
                <tr key={i}>
                  <td>{line.sizeLabel}</td>
                  <td>{line.joints}</td>
                  <td>{line.nailsPerJoint}</td>
                  <td>{line.totalNails}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
