// Written by hand for emf-bmh2k.23 (ADR-0152); the factory does not write or overwrite this file. The asset picker of
// MapTag offers only the assets the tag can map to: the lookup's where in strandvig.kairos.yml keeps the assets in the
// tag's plant (rule SIG-009) that are in service (rule SIG-005). The server rules stay the guard.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderScreen } from "../../../test/render";
import { ok } from "../../../test/resolvers";
import { answer } from "../../../test/server";
import { routes } from "./api";
import { MapTag } from "./MapTag";

const id = {
  kv2Tag: "00000000-0000-4000-8000-000000000001",
  kv1Tag: "00000000-0000-4000-8000-000000000002",
  kv2Motor: "00000000-0000-4000-8000-000000000003",
  kv1Pump: "00000000-0000-4000-8000-000000000004",
  kv2OldMotor: "00000000-0000-4000-8000-000000000005",
} as const;

const tag = (tagId: string, tagName: string, plantCode: string) => ({
  tagId,
  tagName,
  tagDescription: "",
  engineeringUnit: "",
  plantCode,
  mapped: false,
  assetId: null,
  assetNumber: null,
  assetName: null,
});

const asset = (assetId: string, assetNumber: string, plantCode: string, decommissioned: boolean) => ({
  assetId,
  assetNumber,
  assetName: assetNumber,
  functionalLocation: "",
  assetClass: "MOTOR",
  plantCode,
  decommissioned,
});

function serve() {
  answer({
    [`GET ${routes.tagIdLookup}`]: ok([tag(id.kv2Tag, "KV2.P03.VT301", "KV2"), tag(id.kv1Tag, "KV1.P01.FT101", "KV1")]),
    [`GET ${routes.assetIdLookup}`]: ok([
      asset(id.kv2Motor, "10023417", "KV2", false),
      asset(id.kv1Pump, "10030001", "KV1", false),
      asset(id.kv2OldMotor, "10011890", "KV2", true),
    ]),
  });
}

/** The labels the picker of `label` lists, after it opens. */
async function optionsOf(label: string): Promise<string[]> {
  fireEvent.click(await screen.findByRole("button", { name: new RegExp(`(Choose one: |Change )${label}$`) }));
  const list = await screen.findByRole("listbox", { name: label });
  const labels = within(list)
    .getAllByRole("option")
    .map((o) => o.textContent ?? "");
  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  return labels;
}

describe("MapTag asset picker (lookup where, ADR-0152)", () => {
  it("lists only the assets in service in the plant of the tag the launch gives", async () => {
    serve();
    renderScreen(<MapTag open onClose={() => {}} tagId={id.kv2Tag} />);
    await screen.findByText("KV2.P03.VT301");
    expect(await optionsOf("Asset id")).toEqual(["10023417"]);
  });

  it("follows the tag the person picks", async () => {
    serve();
    renderScreen(<MapTag open onClose={() => {}} tagId={id.kv1Tag} />);
    await screen.findByText("KV1.P01.FT101");
    expect(await optionsOf("Asset id")).toEqual(["10030001"]);
  });

  it("lists every asset in service while no tag is picked, and drops an asset the picked tag cannot take", async () => {
    serve();
    renderScreen(<MapTag open onClose={() => {}} assetId={id.kv1Pump} />);
    // No tag yet: the plant condition keeps every row; the decommissioned motor stays out.
    await screen.findByText("10030001");
    expect(await optionsOf("Asset id")).toEqual(["10023417", "10030001"]);
    // The person picks the KV2 tag: the KV1 pump is no longer offered, so the form drops it, and the only KV2 asset in
    // service is the only row, so the picker starts on it (emf-z0djk).
    fireEvent.click(screen.getByRole("button", { name: "Choose one: Tag id" }));
    fireEvent.click(within(await screen.findByRole("listbox", { name: "Tag id" })).getByText("KV2.P03.VT301"));
    await waitFor(() => expect(screen.queryByText("10030001")).not.toBeInTheDocument());
    expect(await screen.findByText("10023417")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Change Asset id" })).toBeInTheDocument();
  });
});
