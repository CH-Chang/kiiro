package app.kiiro.data.payments

private const val REMEMBERED = 20

data class PaymentSample(val packageName: String, val text: String)

object PaymentSamples {
    private val samples = ArrayDeque<PaymentSample>()

    @JvmStatic
    @Synchronized
    fun remember(packageName: String, text: String) {
        samples.addFirst(PaymentSample(packageName, text))
        if (samples.size > REMEMBERED) samples.removeLast()
    }

    @JvmStatic
    @Synchronized
    fun all(): List<PaymentSample> = samples.toList()
}
