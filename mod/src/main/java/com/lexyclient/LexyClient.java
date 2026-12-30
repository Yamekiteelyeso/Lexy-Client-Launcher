package com.lexyclient;

import com.lexyclient.config.LexyConfig;
import com.lexyclient.module.ModuleManager;
import com.lexyclient.screen.ModMenuScreen;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.keybinding.v1.KeyBindingHelper;
import net.fabricmc.fabric.api.client.rendering.v1.HudRenderCallback;
import net.minecraft.client.option.KeyBinding;
import net.minecraft.client.util.InputUtil;
import org.lwjgl.glfw.GLFW;

public final class LexyClient implements ClientModInitializer {
    public static final String MOD_ID = "lexyclient";
    public static LexyConfig CONFIG;
    public static ModuleManager MODULES;
    public static KeyBinding MENU_KEY;

    @Override
    public void onInitializeClient() {
        CONFIG = LexyConfig.load();
        MODULES = new ModuleManager(CONFIG);

        MENU_KEY = KeyBindingHelper.registerKeyBinding(new KeyBinding(
                "key.lexyclient.open_menu",
                InputUtil.Type.KEYSYM,
                GLFW.GLFW_KEY_RIGHT_SHIFT,
                "category.lexyclient"
        ));

        // A single Fabric dispatcher fans out only to currently active modules.
        HudRenderCallback.EVENT.register((drawContext, tickCounter) -> MODULES.render(drawContext));
        ClientTickEvents.END_CLIENT_TICK.register(client -> {
            MODULES.tick(client);
            while (MENU_KEY.wasPressed()) {
                if (client.currentScreen instanceof ModMenuScreen) client.setScreen(null);
                else client.setScreen(new ModMenuScreen());
            }
        });
    }

    public static void saveConfig() {
        CONFIG.save();
    }
}
