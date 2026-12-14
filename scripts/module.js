import { setupAPI } from "./api.js";
import { getAnimationsToAddAndUpdateFlags } from "./enableNewAnimations.js";
import { getTriggersToAddAndUpdateFlags } from "./enableNewTriggers.js";
import { registerTriggerAnimationTemplates } from "./handleTemplates.js";
import { hasJB2A } from "./lib/helpers.js";
import { setupTokenImageFormHooks } from "./lib/token-forms.js";
import { sendUpdateMessage } from "./lib/updateMessage.js";
import { setupSettings } from "./settings.js";

export const MODULE_ID = "pf2e-trigger-animations-trove";

const triggerEngineTriggersPath = `modules/${MODULE_ID}/triggers.json`;

Hooks.once("triggerEngine.registerTriggers", (registerTriggers) => {
  registerTriggers("trigger-engine", "pf2e-trigger", triggerEngineTriggersPath);
});

Hooks.once("init", async function () {
  setupSettings();
  Hooks.once("triggerAnimations.ready", async (api) => {
    registerTriggerAnimationTemplates();
    if (game.user.isGM) {
      window.troveAnimationsAsked = true;
      if (window?.troveTriggersAsked && !window?.troveUpdateSent) {
        const animList = await getAnimationsToAddAndUpdateFlags();
        const triggerList = await getTriggersToAddAndUpdateFlags();
        window.troveUpdateSent = true;
        await sendUpdateMessage({
          animations: animList,
          triggers: triggerList,
        });
      }
    }
    registerNameSuggesters();
  });

  Hooks.once("triggerEngine.ready", async () => {
    if (game.user.isGM) {
      window.troveTriggersAsked = true;
      if (window?.troveAnimationsAsked && !window?.troveUpdateSent) {
        const animList = await getAnimationsToAddAndUpdateFlags();
        const triggerList = await getTriggersToAddAndUpdateFlags();
        window.troveUpdateSent = true;
        await sendUpdateMessage({
          animations: animList,
          triggers: triggerList,
        });
      }
      if (!hasJB2A()) {
        foundry.applications.api.DialogV2.prompt({
          window: {
            title: game.modules.get(MODULE_ID)?.title,
            icon: "fa-solid fa-circle-exclamation",
          },
          position: { left: 100 },
          content: `
          <h2>${game.i18n.localize("pf2e-trigger-animations-trove.notification.no-jb2a.header")}</h2>
          <p>${game.i18n.localize("pf2e-trigger-animations-trove.notification.no-jb2a.body.issue-explained")}</p>
          <p>${game.i18n.format(
            "pf2e-trigger-animations-trove.notification.no-jb2a.body.versions",
            {
              freeLink: "https://foundryvtt.com/packages/JB2A_DnD5e",
              patreonLink: "https://www.patreon.com/cw/JB2A",
            },
          )}</p>
          <p><i>${game.i18n.localize("pf2e-trigger-animations-trove.notification.no-jb2a.body.version-diff-note")}</i></p>`,
        });
      }
    }
  });
});

Hooks.once("ready", async function () {
  registerPresets();
  setupAPI();
  setupTokenImageFormHooks(
    game.settings.get(MODULE_ID, "token-image-form.enable"),
  );
});
// function modifyTriggerAnimationTemplates() {
//   triggerAnimations.api.templates.attack.prefixes = [
//     "trove-attack",
//     "trove-damage",
//   ];
// }

function registerPresets() {
  // Sound
  Sequencer.Presets.add("troveSound", (sound, args) => {
    const radius =
      args?.radius ??
      Math.max(
        canvas?.scene?.width / canvas?.scene?.grid?.size,
        canvas?.scene?.height / canvas?.scene?.grid?.size,
      ) ??
      50;
    return sound
      .radius(radius)
      .alwaysForGMs(true)
      .panSound()
      .muffledEffect({ type: "lowpass", intensity: 4 });
  });

  // Still Image Pop up Top of Character
  Sequencer.Presets.add("troveIconTop", (effect, args) => {
    return effect
      .scaleToObject(0.5)
      .anchor({ x: 0.5, y: 1.2 })
      .spriteAnchor({ x: 0.5, y: 1 })
      .duration(2500)
      .fadeIn(500)
      .fadeOut(1500)
      .scaleOut(0.5, 1500, { ease: "easeInQuad" })
      .scaleIn(0.5, 750, { ease: "easeOutBack" });
  });

  // Sequencer.Presets.add(
  //   "trovePF2eConeHelper",
  //   (effect, args) => {
  //     return effect.spriteRotation(22.5).repeats(2);
  //   },
  //   true,
  // );
}

function registerNameSuggesters() {
  globalThis.triggerAnimations.api.registerTriggerNames(MODULE_ID, (item) => {
    const nameSuggestions = [];
    if (item?.type === "spell") {
      nameSuggestions.push(`spell:${item.slug}`, `spell:${item.uuid}`);
    }
    if (item.system.traits.value.includes("exploration")) {
      nameSuggestions.push(
        `exploration:${item.slug}`,
        `exploration:${item.uuid}`,
      );
    }
    if (!item.system?.ammo?.builtIn && item.system?.ammo?.capacity) {
      nameSuggestions.push(`reload:${item.slug}`, `reload:${item.uuid}`);
    }
    if (
      item.system?.damage?.[0] ||
      item.type === "weapon" ||
      item.description.includes("Damage[")
    ) {
      nameSuggestions.push(
        `damage-roll:${item.slug}`,
        `damage-roll:${item.uuid}`,
      );
    }
    if (item.system?.rules?.some((rule) => rule?.key === "DamageDice")) {
      nameSuggestions.push(`damage-roll-addon:${item.slug}`);
    }
    return nameSuggestions;
  });
}
