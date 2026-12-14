package br.com.simuladorescala.widget;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@CapacitorPlugin(name = "EscalouWidget")
public final class EscalouWidgetPlugin extends Plugin {
    @PluginMethod
    public void syncSchedule(PluginCall call) {
        try {
            if (Boolean.TRUE.equals(call.getBoolean("clear"))) {
                WidgetState.clear(getContext());
                if (WidgetState.read(getContext()) != null) {
                    call.reject("Não foi possível remover a consulta do widget.");
                    return;
                }
            } else {
                JSONObject scale = call.getObject("scale");
                String start = call.getString("start");
                if (scale == null || start == null || start.length() > 16) {
                    call.reject("Escala ou referência inválida.");
                    return;
                }
                JSONObject backup = new JSONObject()
                        .put("format", "simulador-escalas-backup")
                        .put("version", 1).put("scales", new JSONArray().put(scale));
                ScheduleEngine.Scale valid = BackupParser.parse(
                        backup.toString().getBytes(StandardCharsets.UTF_8)).get(0);
                boolean hourly = "ciclo_horas".equals(valid.type);
                LocalDateTime anchor = hourly ? LocalDateTime.parse(start)
                        : LocalDate.parse(start).atTime(LocalTime.MIDNIGHT);
                WidgetState.write(getContext(), new ScheduleEngine.Selection(
                        valid, anchor.toLocalDate(), anchor.toLocalTime()),
                        Boolean.TRUE.equals(call.getBoolean("adjusted")));
            }
            WidgetUpdater.refresh(getContext());
            call.resolve();
        } catch (Exception error) {
            call.reject("Não foi possível atualizar a escala do widget.");
        }
    }
}
