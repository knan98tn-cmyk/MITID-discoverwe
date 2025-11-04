#include <WiFi.h>
#include "AdafruitIO_WiFi.h"
#include <Adafruit_seesaw.h>

#define IO_USERNAME "id"
#define IO_KEY      "password"

Adafruit_seesaw ss;
AdafruitIO_WiFi io(IO_USERNAME, IO_KEY, "thomaswifi", "thomaswifi");

// Feed
AdafruitIO_Feed *moistureFeed = io.feed("moisture");
AdafruitIO_Feed *lightFeed    = io.feed("light");

const int PHOTO_PIN = 34;

void setup() {
  Serial.begin(115200);

  if (!ss.begin(0x36)) {
    Serial.println("Seesaw not found!");
    while (1) delay(1000);
  }

  // Adafruit IO 接続
  io.connect();

  Serial.println("Connecting to Adafruit IO...");
  while(io.status() < AIO_CONNECTED) {
    Serial.print(".");
    delay(500);
  }
  Serial.println("\nConnected to Adafruit IO!");
}

void loop() {
  io.run(); // MQTTハンドル

  // センサー値読み取り
  int moisture = ss.touchRead(0);
  int lightVal = analogRead(PHOTO_PIN);

  Serial.print("Moisture: "); Serial.println(moisture);
  Serial.print("Light: "); Serial.println(lightVal);

  // Adafruit IOに送信
  moistureFeed->save(moisture);
  lightFeed->save(lightVal);

  delay(5000); // 5秒ごとに送信
}
