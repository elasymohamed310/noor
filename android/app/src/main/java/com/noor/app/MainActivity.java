package com.noor.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // the prayer widget bridge must exist before the web layer loads
        registerPlugin(NoorWidgetPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
