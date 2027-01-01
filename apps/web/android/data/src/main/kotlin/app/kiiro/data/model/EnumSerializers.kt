package app.kiiro.data.model

import app.kiiro.domain.CapBasis
import app.kiiro.domain.CardKind
import app.kiiro.domain.PlanPolicy
import app.kiiro.domain.Region
import app.kiiro.domain.RewardPeriod
import app.kiiro.domain.RewardUnit
import app.kiiro.domain.Rounding
import kotlin.enums.EnumEntries
import kotlinx.serialization.KSerializer
import kotlinx.serialization.SerializationException
import kotlinx.serialization.descriptors.PrimitiveKind
import kotlinx.serialization.descriptors.PrimitiveSerialDescriptor
import kotlinx.serialization.encoding.Decoder
import kotlinx.serialization.encoding.Encoder

private val capital = Regex("(?<=.)[A-Z]")

abstract class EnumSerializer<T : Enum<T>>(name: String, entries: EnumEntries<T>) : KSerializer<T> {
    private val keys = entries.associateWith { it.name.replace(capital, "-$0").lowercase() }
    private val values = keys.entries.associate { (value, key) -> key to value }

    override val descriptor = PrimitiveSerialDescriptor("app.kiiro.$name", PrimitiveKind.STRING)

    override fun serialize(encoder: Encoder, value: T) = encoder.encodeString(keys.getValue(value))

    override fun deserialize(decoder: Decoder): T {
        val key = decoder.decodeString()
        return values[key] ?: throw SerializationException("Unknown value: $key")
    }
}

object RegionSerializer : EnumSerializer<Region>("Region", Region.entries)
object CardKindSerializer : EnumSerializer<CardKind>("CardKind", CardKind.entries)
object RewardPeriodSerializer : EnumSerializer<RewardPeriod>("RewardPeriod", RewardPeriod.entries)
object RewardUnitSerializer : EnumSerializer<RewardUnit>("RewardUnit", RewardUnit.entries)
object RoundingSerializer : EnumSerializer<Rounding>("Rounding", Rounding.entries)
object PlanPolicySerializer : EnumSerializer<PlanPolicy>("PlanPolicy", PlanPolicy.entries)
object CapBasisSerializer : EnumSerializer<CapBasis>("CapBasis", CapBasis.entries)
