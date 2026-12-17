package com.tagarena.game.bluetooth

import android.bluetooth.*
import android.bluetooth.le.*
import android.content.Context
import android.os.ParcelUuid
import com.facebook.react.bridge.*
import java.util.UUID

/**
 * Android Native Module bridging BluetoothLeAdvertiser and BluetoothGattServer
 * for Tag Arena's authoritative Host GATT Peripheral mode.
 */
class TagArenaBlePeripheralModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val bluetoothManager: BluetoothManager? =
        reactContext.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    private val bluetoothAdapter: BluetoothAdapter? = bluetoothManager?.adapter
    private var advertiser: BluetoothLeAdvertiser? = null
    private var gattServer: BluetoothGattServer? = null

    override fun getName(): String = "TagArenaBlePeripheral"

    @ReactMethod
    fun isAdvertisingSupported(promise: Promise) {
        val supported = bluetoothAdapter?.isMultipleAdvertisementSupported ?: false
        promise.resolve(supported)
    }

    @ReactMethod
    fun startAdvertising(serviceUuidStr: String, localName: String, promise: Promise) {
        if (bluetoothAdapter == null || !bluetoothAdapter.isEnabled) {
            promise.reject("BLE_OFF", "Bluetooth adapter is disabled.")
            return
        }

        advertiser = bluetoothAdapter.bluetoothLeAdvertiser
        if (advertiser == null) {
            promise.reject("NOT_SUPPORTED", "BLE Advertising is not supported on this chipset.")
            return
        }

        val settings = AdvertiseSettings.Builder()
            .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
            .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH)
            .setConnectable(true)
            .setTimeout(0)
            .build()

        val pUuid = ParcelUuid(UUID.fromString(serviceUuidStr))
        val data = AdvertiseData.Builder()
            .setIncludeDeviceName(true)
            .addServiceUuid(pUuid)
            .build()

        val callback = object : AdvertiseCallback() {
            override fun onStartSuccess(settingsInEffect: AdvertiseSettings?) {
                promise.resolve(true)
            }

            override fun onStartFailure(errorCode: Int) {
                promise.reject("ADV_FAIL", "Advertising failed with error code: $errorCode")
            }
        }

        advertiser?.startAdvertising(settings, data, callback)
    }

    @ReactMethod
    fun stopAdvertising(promise: Promise) {
        advertiser?.stopAdvertising(object : AdvertiseCallback() {})
        promise.resolve(true)
    }
}
