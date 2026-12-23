import assert from "node:assert/strict";
import { act } from "react";
import React from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import test from "node:test";
import {
  DocumentationPhotoDetails,
  DocumentationPhotoSection,
} from "../../../../src/widgets/history/ui/documentation-photo-section";

Object.assign(globalThis, { React });

type GlobalWithDom = typeof globalThis & { window: Window & typeof globalThis; document: Document };

function installDom(): { container: HTMLDivElement; cleanup: () => void } {
  const dom = new JSDOM("<!doctype html><html><body></body></html>");
  const globals = globalThis as GlobalWithDom;
  const previous = { window: globalThis.window, document: globalThis.document };
  const previousActEnvironment = Object.getOwnPropertyDescriptor(globalThis, "IS_REACT_ACT_ENVIRONMENT");
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  Object.defineProperty(globals, "window", { configurable: true, value: dom.window as unknown as Window & typeof globalThis });
  Object.defineProperty(globals, "document", { configurable: true, value: dom.window.document });
  const container = dom.window.document.createElement("div");
  dom.window.document.body.appendChild(container);
  return {
    container,
    cleanup: () => {
      Object.defineProperty(globals, "window", { configurable: true, value: previous.window });
      Object.defineProperty(globals, "document", { configurable: true, value: previous.document });
      if (previousActEnvironment) {
        Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", previousActEnvironment);
      } else {
        delete (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
      }
      dom.window.close();
    },
  };
}

const photo = (id: string, capturedAt: string) => ({
  id,
  user_id: "user-1",
  client_submission_id: `submission-${id}`,
  image_url: `https://example.test/${id}.jpg`,
  location: "Ikot Palengke",
  location_latitude: null,
  location_longitude: null,
  stall_number: null,
  captured_at: capturedAt,
  created_at: capturedAt,
  updated_at: capturedAt,
});

test("documentation photos start collapsed and expose the expand toggle", () => {
  const markup = renderToStaticMarkup(
    <DocumentationPhotoSection
      photos={[
        photo("photo-1", "2026-10-15T08:00:00.000Z"),
        photo("photo-2", "2026-10-15T07:00:00.000Z"),
        photo("photo-3", "2026-10-15T06:00:00.000Z"),
        photo("photo-4", "2026-10-15T05:00:00.000Z"),
      ]}
      pendingPhotos={[]}
    />,
  );

  assert.equal((markup.match(/data-testid="documentation-photo-card-layout"/g) ?? []).length, 0);
  assert.match(markup, /4 photos/);
  assert.match(markup, /aria-expanded="false"/);
  assert.match(markup, /Show documentation photos/);
  assert.doesNotMatch(markup, /grid-cols-3/);
});

test("documentation photos stay collapsed until requested and use compact cards", async () => {
  const { container, cleanup } = installDom();
  const root: Root = createRoot(container);

  try {
    await act(async () => {
      root.render(
        <DocumentationPhotoSection
          photos={[
            photo("photo-1", "2026-10-15T08:00:00.000Z"),
            photo("photo-2", "2026-10-15T07:00:00.000Z"),
            photo("photo-3", "2026-10-15T06:00:00.000Z"),
            photo("photo-4", "2026-10-15T05:00:00.000Z"),
          ]}
          pendingPhotos={[]}
        />,
      );
    });

    assert.equal(container.querySelectorAll('[data-testid="documentation-photo-card-layout"]').length, 0);
    const showButton = container.querySelector('button[aria-expanded="false"]');
    assert.ok(showButton);
    assert.match(showButton.textContent ?? "", /Show documentation photos/);

    await act(async () => (showButton as HTMLButtonElement).click());

    assert.equal(container.querySelectorAll('[data-testid="documentation-photo-card-layout"]').length, 4);
    assert.match(container.textContent ?? "", /Documentation photo/);
    assert.match(container.textContent ?? "", /No analysis result/);
    assert.match(container.textContent ?? "", /View details/);
    assert.match(container.textContent ?? "", /Hide documentation photos/);
    assert.doesNotMatch(container.innerHTML, /grid-cols-3/);
  } finally {
    await act(async () => root.unmount());
    cleanup();
  }
});

test("View details contains the complete documentation photo details", () => {
  const savedPhoto = { ...photo("photo-1", "2026-10-15T08:00:00.000Z"), stall_number: "A-12" };
  const markup = renderToStaticMarkup(
    <DocumentationPhotoDetails
      entry={{
        kind: "saved",
        key: "saved-photo-1",
        capturedAt: savedPhoto.captured_at,
        location: savedPhoto.location,
        photo: savedPhoto,
      }}
      imageUrl={savedPhoto.image_url}
    />,
  );

  assert.match(markup, /Documentation photo details/);
  assert.match(markup, /Enlarge documentation photo/);
  assert.match(markup, /Tap to enlarge/);
  assert.match(markup, /Photo type/);
  assert.match(markup, /No analysis performed/);
  assert.match(markup, /Captured/);
  assert.match(markup, /Ikot Palengke/);
  assert.match(markup, /A-12/);
  assert.match(markup, /Saved to history/);
});

test("View details identifies an offline photo waiting to sync", () => {
  const capturedAt = "2026-10-15T08:00:00.000Z";
  const markup = renderToStaticMarkup(
    <DocumentationPhotoDetails
      entry={{
        kind: "pending",
        key: "pending-photo-1",
        capturedAt,
        location: "Ikot Palengke",
        photo: {
          id: "pending-photo-1",
          imageData: new ArrayBuffer(0),
          imageType: "image/jpeg",
          imageName: "stall.jpg",
          location: "Ikot Palengke",
          locationLatitude: null,
          locationLongitude: null,
          stallNumber: "B-04",
          capturedAt,
          queuedAt: capturedAt,
          userId: "user-1",
        },
      }}
      imageUrl="blob:pending-photo-1"
    />,
  );

  assert.match(markup, /Waiting to sync/);
  assert.match(markup, /B-04/);
});
