package br.com.simuladorescala.widget;

import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.ActivityCallback;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@CapacitorPlugin(name = "EscalouWidget")
public final class EscalouWidgetPlugin extends Plugin {
    @PluginMethod
    public void saveBackup(PluginCall call) {
        String name = call.getString("name");
        String text = call.getString("text");
        if (name == null || !name.matches("(?:escalou-backup-v3|backup-widget-v1)-[0-9]{4}-[0-9]{2}-[0-9]{2}\\.json")
                || text == null || text.isEmpty() || text.getBytes(StandardCharsets.UTF_8).length > 512 * 1024) {
            call.reject("Arquivo de backup inválido.");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType("application/json")
                .putExtra(Intent.EXTRA_TITLE, name);
        try {
            startActivityForResult(call, intent, "completeBackup");
        } catch (Exception error) {
            call.reject("Não foi possível abrir o seletor de arquivos.");
        }
    }

    @ActivityCallback
    private void completeBackup(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject response = new JSObject();
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
            call.resolve(response.put("saved", false));
            return;
        }
        try (OutputStream output = getContext().getContentResolver().openOutputStream(result.getData().getData(), "w")) {
            if (output == null) throw new IllegalStateException("Arquivo indisponível");
            output.write(call.getString("text").getBytes(StandardCharsets.UTF_8));
        } catch (Exception error) {
            call.reject("Não foi possível salvar o backup. Se foi criado um arquivo incompleto, descarte-o.");
            return;
        }
        call.resolve(response.put("saved", true));
    }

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
                        Boolean.TRUE.equals(call.getBoolean("adjusted")), call.getArray("adjustedDates"));
            }
            WidgetUpdater.refresh(getContext());
            call.resolve();
        } catch (Exception error) {
            call.reject("Não foi possível atualizar a escala do widget.");
        }
    }
}
