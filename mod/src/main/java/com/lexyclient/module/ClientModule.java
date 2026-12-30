package com.lexyclient.module;

import com.lexyclient.config.LexyConfig;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;

public abstract class ClientModule {
    private final String id;
    private final String name;
    private final String category;
    private final String description;
    protected final LexyConfig.ModuleOptions options;
    private boolean enabled;

    protected ClientModule(LexyConfig config, String id, String name, String category,
                           String description, boolean defaultEnabled) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.description = description;
        this.options = config.module(id, defaultEnabled);
        this.enabled = options.enabled;
    }

    public final String id() { return id; }
    public final String name() { return name; }
    public final String category() { return category; }
    public final String description() { return description; }
    public final boolean enabled() { return enabled; }
    public final LexyConfig.ModuleOptions options() { return options; }

    final void setEnabledInternal(boolean value) {
        enabled = value;
        options.enabled = value;
    }

    public boolean hasTick() { return false; }
    public boolean hasRender() { return true; }
    public void onEnable() {}
    public void onDisable() {}
    public void tick(MinecraftClient client) {}
    public abstract void render(MinecraftClient client, DrawContext context);
}
