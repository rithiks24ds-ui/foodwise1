"""
FoodWise — Reference Food Freshness & Category Classifier Training Script
Datasets Referenced (Total 2,27,790 images):
  1. Food-101: 101,000 images
  2. Food Freshness Dataset: 70,000 images
  3. Waste Segregation Dataset: 56,790 images
Note: Offline ML blueprint for future TensorFlow/TFLite deployment.
"""

import json
from pathlib import Path

MODEL_METADATA = {
    "architecture": "MobileNetV2",
    "input_shape": [224, 224, 3],
    "total_reference_photos": 227790,
    "classes": ["LIKELY_FRESH_GREEN", "USE_WITH_CAUTION_YELLOW", "NOT_SUITABLE_RED"],
}


def build_and_train_blueprint(data_dir: str = "./datasets", epochs: int = 15):
    try:
        import tensorflow as tf
    except ImportError:
        print("TensorFlow not installed. Writing model metadata blueprint only.")
        Path("model-info.json").write_text(json.dumps(MODEL_METADATA, indent=2))
        return

    base_model = tf.keras.applications.MobileNetV2(
        input_shape=(224, 224, 3), include_top=False, weights="imagenet"
    )
    base_model.trainable = False

    inputs = tf.keras.Input(shape=(224, 224, 3))
    x = tf.keras.applications.mobilenet_v2.preprocess_input(inputs)
    x = base_model(x, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D()(x)
    x = tf.keras.layers.Dropout(0.2)(x)
    outputs = tf.keras.layers.Dense(3, activation="softmax")(x)

    model = tf.keras.Model(inputs, outputs)
    model.compile(
        optimizer="adam",
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )
    print("Compiled FoodWise MobileNetV2 blueprint for:", data_dir, "epochs:", epochs)
    return model


if __name__ == "__main__":
    build_and_train_blueprint()
