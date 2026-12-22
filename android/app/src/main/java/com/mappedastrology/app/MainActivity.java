package com.mappedastrology.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;
import com.mappedastrology.app.widgets.MappedWidgetsPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Local plugins have to be registered before the bridge starts.
        registerPlugin(MappedWidgetsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
