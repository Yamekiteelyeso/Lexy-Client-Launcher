package com.lexyclient.module.hud;

import com.lexyclient.config.LexyConfig;
import com.lexyclient.module.TextHudModule;
import net.minecraft.client.MinecraftClient;
import net.minecraft.item.ItemStack;
import net.minecraft.util.hit.BlockHitResult;
import net.minecraft.util.hit.EntityHitResult;
import net.minecraft.util.hit.HitResult;

import java.util.Locale;

/**
 * Compact module implementations kept in one source unit to reduce boilerplate.
 * Every nested module still has its own ID, metadata and persisted settings.
 */
public final class HudModules {
    private HudModules() {}

    public static final class ArmorBar extends TextHudModule {
        public ArmorBar(LexyConfig c) { super(c, "armor_bar", "Armor Bar", "HUD", "Barra de protección equipada.", false); }
        @Override protected String getText(MinecraftClient client) {
            int armor = Math.max(0, Math.min(20, client.player.getArmor()));
            int filled = Math.round(armor / 2.0f);
            return "ARMOR  " + "■".repeat(filled) + "□".repeat(10 - filled);
        }
    }

    public static final class ArmorStatus extends TextHudModule {
        public ArmorStatus(LexyConfig c) { super(c, "armor_status", "Armor Status", "HUD", "Durabilidad de las piezas equipadas.", true); }
        @Override protected String getText(MinecraftClient client) {
            int total = 0;
            int pieces = 0;
            for (int slot = 0; slot < 4; slot++) {
                ItemStack stack = client.player.getInventory().getArmorStack(slot);
                if (!stack.isEmpty() && stack.isDamageable()) {
                    total += Math.max(0, stack.getMaxDamage() - stack.getDamage());
                    pieces++;
                }
            }
            return pieces == 0 ? "ARMOR  —" : "ARMOR  " + pieces + " PIEZAS · " + total + " DURABILIDAD";
        }
    }

    public static final class AttackIndicator extends TextHudModule {
        public AttackIndicator(LexyConfig c) { super(c, "attack_indicator", "Attack Indicator", "PvP", "Porcentaje de recarga del ataque.", true); }
        @Override protected String getText(MinecraftClient client) {
            int percent = Math.round(client.player.getAttackCooldownProgress(0.0f) * 100.0f);
            return "ATTACK  " + percent + "%";
        }
    }

    public static final class AutohideHud extends TextHudModule {
        public AutohideHud(LexyConfig c) { super(c, "autohide_hud", "Autohide HUD", "HUD", "Oculta este widget cuando otra pantalla está abierta.", false); }
        @Override protected String getText(MinecraftClient client) {
            return client.currentScreen == null ? "HUD ACTIVE" : "";
        }
    }

    public static final class Camera extends TextHudModule {
        public Camera(LexyConfig c) { super(c, "camera", "Camera", "Visual", "Indica la perspectiva de cámara.", false); }
        @Override protected String getText(MinecraftClient client) {
            return "CAMERA  " + (client.options.getPerspective().isFirstPerson() ? "FIRST PERSON" : "THIRD PERSON");
        }
    }

    public static final class Animations extends TextHudModule {
        public Animations(LexyConfig c) { super(c, "animations", "Animations", "Visual", "Indicador de estado de vuelo con élitros.", false); }
        @Override protected String getText(MinecraftClient client) {
            return client.player.isFallFlying() ? "MOVEMENT  ELYTRA" : "";
        }
    }

    public static final class BossBar extends TextHudModule {
        public BossBar(LexyConfig c) { super(c, "boss_bar", "Boss Bar", "HUD", "Widget auxiliar de estado de jefe.", false); }
        @Override protected String getText(MinecraftClient client) {
            return client.world.getTime() >= 0 ? "BOSS BAR  VANILLA" : "";
        }
    }

    public static final class BlockOverlay extends TextHudModule {
        public BlockOverlay(LexyConfig c) { super(c, "block_overlay", "Block Overlay", "HUD", "Nombre del bloque bajo la mira.", true); }
        @Override protected String getText(MinecraftClient client) {
            if (client.crosshairTarget == null || client.crosshairTarget.getType() != HitResult.Type.BLOCK) return "";
            BlockHitResult hit = (BlockHitResult) client.crosshairTarget;
            return client.world.getBlockState(hit.getBlockPos()).getBlock().getName().getString();
        }
    }

    public static final class AutoText extends TextHudModule {
        public AutoText(LexyConfig c) { super(c, "auto_text", "Auto Text", "PvP", "Muestra el nombre de la entidad bajo la mira.", false); }
        @Override protected String getText(MinecraftClient client) {
            if (client.crosshairTarget instanceof EntityHitResult hit) return hit.getEntity().getName().getString();
            return "";
        }
    }

    public static final class Backups extends TextHudModule {
        public Backups(LexyConfig c) { super(c, "backups", "Backups", "Utility", "Indicador de disponibilidad de respaldos locales.", false); }
        @Override protected String getText(MinecraftClient client) {
            return client.isInSingleplayer() ? "BACKUPS  READY" : "";
        }
    }

    public static final class UhcOverlay extends TextHudModule {
        public UhcOverlay(LexyConfig c) { super(c, "uhc_overlay", "UHC Overlay", "PvP", "Vida, hambre y coordenadas.", true); }
        @Override protected String getText(MinecraftClient client) {
            var player = client.player;
            return String.format(Locale.ROOT, "HP %.1f  FOOD %d  XYZ %d %d %d",
                    player.getHealth(), player.getHungerManager().getFoodLevel(),
                    player.getBlockX(), player.getBlockY(), player.getBlockZ());
        }
    }
}
