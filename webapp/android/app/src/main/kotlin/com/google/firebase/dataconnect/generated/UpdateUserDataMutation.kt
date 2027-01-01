
@file:Suppress(
  "KotlinRedundantDiagnosticSuppress",
  "PropertyName",
  "MayBeConstant",
  "RedundantVisibilityModifier",
  "RedundantCompanionReference",
  "RemoveEmptyClassBody",
  "SpellCheckingInspection",
  "unused",
)

package com.google.firebase.dataconnect.generated



public interface UpdateUserDataMutation :
    com.google.firebase.dataconnect.generated.GeneratedMutation<
      ExampleConnector,
      UpdateUserDataMutation.Data,
      Unit
    >
{
  

  
    @kotlinx.serialization.Serializable
  public data class Data(
  
    val user_update: UserKey?,
  
    val wordList_update: WordListKey?,
  
    val word_update: WordKey?,
  
    val userProgress_update: UserProgressKey?,
  
  ) {
    
    
  }
  

  public companion object {
    public val operationName: String = "UpdateUserData"

    public val dataDeserializer: kotlinx.serialization.DeserializationStrategy<Data> =
      kotlinx.serialization.serializer()

    public val variablesSerializer: kotlinx.serialization.SerializationStrategy<Unit> =
      kotlinx.serialization.serializer()
  }
}

public fun UpdateUserDataMutation.ref(
  
): com.google.firebase.dataconnect.MutationRef<
    UpdateUserDataMutation.Data,
    Unit
  > =
  ref(
    
      Unit
    
  )

public suspend fun UpdateUserDataMutation.execute(

  

  ): com.google.firebase.dataconnect.MutationResult<
    UpdateUserDataMutation.Data,
    Unit
  > =
  ref(
    
  ).execute()


