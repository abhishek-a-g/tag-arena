import Foundation
import CoreBluetooth
import React

/**
 * iOS Native Module bridging CBPeripheralManager for Tag Arena's Host GATT Peripheral mode.
 */
@objc(TagArenaBlePeripheral)
class TagArenaBlePeripheralModule: NSObject, CBPeripheralManagerDelegate {
    private var peripheralManager: CBPeripheralManager?
    private var isAdvertising = false

    override init() {
        super.init()
        self.peripheralManager = CBPeripheralManager(delegate: self, queue: nil)
    }

    @objc
    static func requiresMainQueueSetup() -> Bool {
        return false
    }

    func peripheralManagerDidUpdateState(_ peripheral: CBPeripheralManager) {
        // State updates monitored by CoreBluetooth
    }

    @objc
    func isAdvertisingSupported(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        let supported = (peripheralManager?.state == .poweredOn)
        resolve(supported)
    }

    @objc
    func startAdvertising(_ serviceUuidStr: String, localName: String, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        guard let manager = peripheralManager, manager.state == .poweredOn else {
            reject("BLE_OFF", "Bluetooth is powered off or unauthorized.", nil)
            return
        }

        let serviceUUID = CBUUID(string: serviceUuidStr)
        let advertisementData: [String: Any] = [
            CBAdvertisementDataServiceUUIDsKey: [serviceUUID],
            CBAdvertisementDataLocalNameKey: localName
        ]

        manager.startAdvertising(advertisementData)
        isAdvertising = true
        resolve(true)
    }

    @objc
    func stopAdvertising(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        peripheralManager?.stopAdvertising()
        isAdvertising = false
        resolve(true)
    }
}
