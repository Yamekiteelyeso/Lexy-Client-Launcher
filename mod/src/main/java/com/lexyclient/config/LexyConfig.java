package com.lexyclient.config;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import net.fabricmc.loader.api.FabricLoader;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;

public final class LexyConfig {
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Path FILE = FabricLoader.getInstance().getConfigDir().resolve("lexyclient.json");

    public String titleStyle = "CUSTOM";
    public String pauseStyle = "CUSTOM";
    public String hudStyle = "CUSTOM";
    public Map<String, ModuleOptions> modules = new LinkedHashMap<>();

    public static LexyConfig load() {
        try {
            if (Files.exists(FILE)) {
                LexyConfig loaded = GSON.fromJson(Files.readString(FILE, StandardCharsets.UTF_8), LexyConfig.class);
                if (loaded != null) {
                    if (loaded.modules == null) loaded.modules = new LinkedHashMap<>();
                    return loaded;
                }
            }
        } catch (Exception exception) {
            System.err.println("[Lexy Client] Could not read config: " + exception.getMessage());
        }
        return new LexyConfig();
    }

    public ModuleOptions module(String id, boolean defaultEnabled) {
        return modules.computeIfAbsent(id, ignored -> {
            ModuleOptions options = new ModuleOptions();
            options.enabled = defaultEnabled;
            return options;
        });
    }

    public void save() {
        try {
            Files.createDirectories(FILE.getParent());
            Files.writeString(FILE, GSON.toJson(this), StandardCharsets.UTF_8);
        } catch (IOException exception) {
            System.err.println("[Lexy Client] Could not save config: " + exception.getMessage());
        }
    }

    public static final class ModuleOptions {
        public boolean enabled;
        public boolean favorite;
        public String hudStyle = "CUSTOM";
        public int x = 12;
        public int y = 12;
        public float scale = 1.0f;
        public int color = 0xFFFFFFFF;
    }
}
