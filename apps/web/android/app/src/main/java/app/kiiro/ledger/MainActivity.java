package app.kiiro.ledger;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import app.kiiro.data.settings.AppInterface;
import app.kiiro.data.settings.AppInterfaceStore;
import app.kiiro.screens.ChooserActivity;
import app.kiiro.screens.NativeActivity;

public class MainActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Intent target = new Intent(this, targetFor(new AppInterfaceStore(this).getChoice()));
        target.setAction(getIntent().getAction());
        if (getIntent().getExtras() != null) target.putExtras(getIntent().getExtras());
        startActivity(target);
        finish();
    }

    private static Class<? extends Activity> targetFor(AppInterface choice) {
        if (choice == null) return ChooserActivity.class;
        return choice == AppInterface.Native ? NativeActivity.class : WebActivity.class;
    }
}
