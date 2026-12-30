package com.lexyclient.module;

import com.lexyclient.config.LexyConfig;
import com.lexyclient.module.hud.HudModules;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public final class ModuleManager {
    private final LexyConfig config;
    private final List<ClientModule> modules = new ArrayList<>();
    private final List<ClientModule> activeRender = new ArrayList<>();
    private final List<ClientModule> activeTick = new ArrayList<>();

    public ModuleManager(LexyConfig config) {
        this.config = config;
        register(new HudModules.ArmorBar(config));
        register(new HudModules.ArmorStatus(config));
        register(new HudModules.AttackIndicator(config));
        register(new HudModules.AutohideHud(config));
        register(new HudModules.Camera(config));
        register(new HudModules.Animations(config));
        register(new HudModules.BossBar(config));
        register(new HudModules.BlockOverlay(config));
        register(new HudModules.AutoText(config));
        register(new HudModules.Backups(config));
        register(new HudModules.UhcOverlay(config));
        config.save();
    }

    private void register(ClientModule module) {
        modules.add(module);
        if (module.enabled()) activate(module);
    }

    private void activate(ClientModule module) {
        if (module.hasRender() && !activeRender.contains(module)) activeRender.add(module);
        if (module.hasTick() && !activeTick.contains(module)) activeTick.add(module);
        module.onEnable();
    }

    private void deactivate(ClientModule module) {
        activeRender.remove(module);
        activeTick.remove(module);
        module.onDisable();
    }

    public List<ClientModule> getModules() {
        return Collections.unmodifiableList(modules);
    }

    public ClientModule get(String id) {
        for (ClientModule module : modules) if (module.id().equals(id)) return module;
        return null;
    }

    public void setEnabled(String id, boolean enabled) {
        ClientModule module = get(id);
        if (module == null || module.enabled() == enabled) return;
        module.setEnabledInternal(enabled);
        if (enabled) activate(module);
        else deactivate(module);
        config.save();
    }

    public void toggleFavorite(String id) {
        ClientModule module = get(id);
        if (module == null) return;
        module.options().favorite = !module.options().favorite;
        config.save();
    }

    public void render(DrawContext context) {
        MinecraftClient client = MinecraftClient.getInstance();
        for (int i = 0; i < activeRender.size(); i++) {
            activeRender.get(i).render(client, context);
        }
    }

    public void tick(MinecraftClient client) {
        for (int i = 0; i < activeTick.size(); i++) {
            activeTick.get(i).tick(client);
        }
    }
}
